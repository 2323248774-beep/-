(function (global) {
  "use strict";

  function defaultGatewayUrl() {
    if (global.location.protocol === "file:") {
      return "ws://127.0.0.1:18789";
    }
    var protocol = global.location.protocol === "https:" ? "wss:" : "ws:";
    return protocol + "//" + (global.location.host || "127.0.0.1:18789");
  }

  function normalizeGatewayUrl(value) {
    var raw = String(value || "").trim();
    if (!raw) return defaultGatewayUrl();
    if (/^https:\/\//i.test(raw)) return raw.replace(/^https:/i, "wss:");
    if (/^http:\/\//i.test(raw)) return raw.replace(/^http:/i, "ws:");
    if (/^wss?:\/\//i.test(raw)) return raw;
    return "ws://" + raw;
  }

  function GatewayClient(options) {
    options = options || {};
    this.url = normalizeGatewayUrl(options.url);
    this.clientId = options.clientId || "family-pwa";
    this.version = options.version || "2.0.0";
    this.onStatus = typeof options.onStatus === "function" ? options.onStatus : function () {};
    this.onEvent = typeof options.onEvent === "function" ? options.onEvent : function () {};
    this.ws = null;
    this.status = "idle";
    this.pending = Object.create(null);
    this.requestId = 0;
    this.reconnectAttempts = 0;
    this.reconnectTimer = null;
    this.connectTimer = null;
    this.connectPromise = null;
    this.connectResolve = null;
    this.connectReject = null;
    this.shouldReconnect = true;
    this.connectSent = false;
  }

  GatewayClient.prototype.setStatus = function (status, detail) {
    this.status = status;
    try {
      this.onStatus(status, detail || {});
    } catch (err) {
      /* a status listener must never break the socket */
    }
  };

  GatewayClient.prototype.setUrl = function (value) {
    var next = normalizeGatewayUrl(value);
    if (next === this.url) return false;
    this.url = next;
    this.close();
    return true;
  };

  GatewayClient.prototype.getUrl = function () {
    return this.url;
  };

  GatewayClient.prototype.isConnected = function () {
    return this.status === "connected" && this.ws && this.ws.readyState === WebSocket.OPEN;
  };

  GatewayClient.prototype.connect = function () {
    var self = this;
    if (this.isConnected()) return Promise.resolve();
    if (this.connectPromise) return this.connectPromise;

    this.shouldReconnect = true;
    this.clearReconnectTimer();
    this.connectPromise = new Promise(function (resolve, reject) {
      self.connectResolve = resolve;
      self.connectReject = reject;
    });

    this.setStatus("connecting");
    try {
      this.ws = new WebSocket(this.url);
    } catch (err) {
      this.failConnect(err);
      return this.connectPromise;
    }

    this.ws.onopen = function () {
      self.connectSent = false;
      self.setStatus("connecting");
      self.connectTimer = global.setTimeout(function () {
        if (!self.connectSent) self.sendConnect();
      }, 1200);
    };

    this.ws.onmessage = function (event) {
      self.handleMessage(event);
    };

    this.ws.onerror = function () {
      /* onclose handles the visible failure state */
    };

    this.ws.onclose = function () {
      var wasConnected = self.status === "connected";
      self.clearConnectTimer();
      self.rejectAllPending(new Error("gateway connection closed"));
      self.setStatus("disconnected");
      if (!wasConnected) self.failConnect(new Error("gateway connection closed"));
      if (self.shouldReconnect) self.scheduleReconnect();
    };

    return this.connectPromise;
  };

  GatewayClient.prototype.sendConnect = function () {
    var self = this;
    if (this.connectSent || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.connectSent = true;
    this.clearConnectTimer();

    this._sendRequest(
      "connect",
      {
        minProtocol: 3,
        maxProtocol: 3,
        client: {
          id: this.clientId,
          version: this.version,
          platform: global.navigator && global.navigator.platform ? global.navigator.platform : "web",
          mode: "webchat"
        },
        role: "operator",
        scopes: ["operator.read"],
        caps: []
      },
      10000
    )
      .then(function () {
        self.reconnectAttempts = 0;
        self.setStatus("connected");
        if (self.connectResolve) {
          self.connectResolve();
          self.connectResolve = null;
          self.connectReject = null;
          self.connectPromise = null;
        }
      })
      .catch(function (err) {
        self.setStatus("disconnected", { error: String(err && err.message ? err.message : err) });
        self.failConnect(err);
        try {
          if (self.ws) self.ws.close();
        } catch (closeErr) {
          /* ignore */
        }
      });
  };

  GatewayClient.prototype.handleMessage = function (event) {
    var data;
    try {
      data = JSON.parse(String(event.data));
    } catch (err) {
      return;
    }

    if (!data || typeof data !== "object") return;

    if (data.type === "event") {
      if (data.event === "connect.challenge") {
        this.sendConnect();
        return;
      }
      try {
        this.onEvent(data.event, data.payload, data);
      } catch (err) {
        /* ignore listener errors */
      }
      return;
    }

    if (data.type !== "res" || data.id == null) return;
    var pending = this.pending[data.id];
    if (!pending) return;
    delete this.pending[data.id];
    global.clearTimeout(pending.timer);
    if (data.ok) {
      pending.resolve(data.payload);
    } else {
      var error = data.error || { message: "gateway request failed" };
      pending.reject(error);
    }
  };

  GatewayClient.prototype.request = function (method, params, timeoutMs) {
    if (!this.isConnected()) {
      return Promise.reject(new Error("gateway is not connected"));
    }
    return this._sendRequest(method, params, timeoutMs);
  };

  GatewayClient.prototype._sendRequest = function (method, params, timeoutMs) {
    var self = this;
    var timeout = typeof timeoutMs === "number" ? timeoutMs : 12000;
    return new Promise(function (resolve, reject) {
      if (!self.ws || self.ws.readyState !== WebSocket.OPEN) {
        reject(new Error("gateway is not connected"));
        return;
      }
      var id = "family-" + Date.now().toString(36) + "-" + ++self.requestId;
      var timer = global.setTimeout(function () {
        delete self.pending[id];
        reject(new Error("gateway request timed out"));
      }, timeout);
      self.pending[id] = {
        resolve: resolve,
        reject: reject,
        timer: timer
      };
      try {
        self.ws.send(
          JSON.stringify({
            type: "req",
            id: id,
            method: method,
            params: params || {}
          })
        );
      } catch (err) {
        global.clearTimeout(timer);
        delete self.pending[id];
        reject(err);
      }
    });
  };

  GatewayClient.prototype.failConnect = function (err) {
    this.clearConnectTimer();
    if (this.connectReject) {
      this.connectReject(err || new Error("gateway connection failed"));
      this.connectReject = null;
      this.connectResolve = null;
      this.connectPromise = null;
    }
  };

  GatewayClient.prototype.rejectAllPending = function (err) {
    var ids = Object.keys(this.pending);
    for (var i = 0; i < ids.length; i += 1) {
      var pending = this.pending[ids[i]];
      global.clearTimeout(pending.timer);
      pending.reject(err);
      delete this.pending[ids[i]];
    }
  };

  GatewayClient.prototype.scheduleReconnect = function () {
    var self = this;
    if (!this.shouldReconnect || this.reconnectTimer) return;
    if (this.reconnectAttempts >= 8) return;
    var delay = Math.min(2000 * Math.pow(1.7, this.reconnectAttempts), 30000);
    this.reconnectAttempts += 1;
    this.reconnectTimer = global.setTimeout(function () {
      self.reconnectTimer = null;
      self.connect().catch(function () {
        /* onclose will schedule the next attempt */
      });
    }, delay);
  };

  GatewayClient.prototype.clearReconnectTimer = function () {
    if (this.reconnectTimer) {
      global.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  };

  GatewayClient.prototype.clearConnectTimer = function () {
    if (this.connectTimer) {
      global.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
  };

  GatewayClient.prototype.close = function () {
    this.shouldReconnect = false;
    this.clearReconnectTimer();
    this.clearConnectTimer();
    this.rejectAllPending(new Error("gateway connection closed"));
    if (this.ws) {
      try {
        this.ws.close();
      } catch (err) {
        /* ignore */
      }
    }
    this.ws = null;
    this.connectPromise = null;
    this.connectResolve = null;
    this.connectReject = null;
    this.setStatus("disconnected");
  };

  global.GatewayClient = GatewayClient;
  global.GatewayClient.defaultGatewayUrl = defaultGatewayUrl;
  global.GatewayClient.normalizeGatewayUrl = normalizeGatewayUrl;
})(window);
