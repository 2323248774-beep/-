(function (global) {
  "use strict";

  function isoMinutesAgo(minutes) {
    return new Date(Date.now() - minutes * 60 * 1000).toISOString();
  }

  function todayKey() {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  var profiles = [
    {
      id: "ba_noi",
      name: "老人一",
      age: 82,
      active: true,
      room: "房间",
      contacts: [
        {
          name: "小明",
          relation: "儿子",
          phone: "0900000000"
        },
        {
          name: "阿兰",
          relation: "女儿",
          phone: "0900000001"
        }
      ],
      ha_entities: {
        temperature: "sensor.grandma_room_temperature",
        humidity: "sensor.grandma_room_humidity",
        presence: "binary_sensor.grandma_room_presence",
        motion: "sensor.grandma_room_motion_minutes",
        media_player: "media_player.grandma_room",
        light: "light.grandma_room",
        camera: "camera.grandma_room"
      }
    },
    {
      id: "ong_ngoai",
      name: "老人二",
      age: 86,
      active: true,
      room: "客厅",
      contacts: [
        {
          name: "阿花",
          relation: "女儿",
          phone: "0900000002"
        }
      ],
      ha_entities: {
        temperature: "sensor.living_room_temperature",
        humidity: "sensor.living_room_humidity",
        presence: "binary_sensor.living_room_presence",
        motion: "sensor.living_room_motion_minutes",
        media_player: "media_player.living_room",
        light: "light.living_room",
        camera: "camera.living_room"
      }
    }
  ];

  var elderData = {
    ba_noi: {
      status: "normal",
      temperature: 26.4,
      humidity: 58,
      presence: true,
      motionMinutes: 8,
      sleepHours: 6.8,
      medsTaken: 2,
      medsTotal: 3,
      medications: [
        { name: "血压", time: "07:00", taken: true },
        { name: "维生素D", time: "12:00", taken: true },
        { name: "钙片", time: "18:00", taken: false }
      ],
      lastCheck: isoMinutesAgo(5),
      lastActivity: isoMinutesAgo(8),
      health: [
        {
          type: "blood_pressure",
          label: "血压",
          value: "128/82",
          unit: "mmHg",
          status: "normal",
          timestamp: isoMinutesAgo(240)
        },
        {
          type: "heart_rate",
          label: "心率",
          value: "74",
          unit: "bpm",
          status: "normal",
          timestamp: isoMinutesAgo(245)
        },
        {
          type: "spo2",
          label: "SpO2",
          value: "97",
          unit: "%",
          status: "normal",
          timestamp: isoMinutesAgo(250)
        }
      ],
      events: [
        {
          kind: "check",
          level: "normal",
          timestamp: isoMinutesAgo(5)
        },
        {
          kind: "med",
          name: "维生素D",
          timestamp: isoMinutesAgo(310)
        },
        {
          kind: "visitor",
          name: "阿兰",
          timestamp: isoMinutesAgo(420)
        },
        {
          kind: "exercise",
          timestamp: isoMinutesAgo(500)
        }
      ],
      alerts: [
        {
          level: "warning",
          title: "今天还有一次药没吃",
          body: "18:00 的 钙片 还没有记录。",
          timestamp: isoMinutesAgo(25)
        },
        {
          level: "info",
          title: "昨晚睡了 6.8 小时",
          body: "比平时少一点，今天可以多留意精神状态。",
          timestamp: isoMinutesAgo(540)
        }
      ]
    },
    ong_ngoai: {
      status: "attention",
      temperature: 25.1,
      humidity: 61,
      presence: false,
      motionMinutes: 42,
      sleepHours: 7.4,
      medsTaken: 1,
      medsTotal: 2,
      medications: [
        { name: "心血管药", time: "08:00", taken: true },
        { name: "钙片", time: "19:00", taken: false }
      ],
      lastCheck: isoMinutesAgo(9),
      lastActivity: isoMinutesAgo(42),
      health: [
        {
          type: "blood_pressure",
          label: "血压",
          value: "142/88",
          unit: "mmHg",
          status: "high",
          timestamp: isoMinutesAgo(180)
        }
      ],
      events: [
        {
          kind: "check",
          level: "attention",
          timestamp: isoMinutesAgo(9)
        },
        {
          kind: "med",
          name: "心血管药",
          timestamp: isoMinutesAgo(360)
        }
      ],
      alerts: [
        {
          level: "warning",
          title: "客厅有一阵子没检测到活动",
          body: "已经 42 分钟没有明显活动，建议看一眼。",
          timestamp: isoMinutesAgo(9)
        }
      ]
    }
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  global.MOCK_DATA = {
    profiles: profiles,
    getProfiles: function () {
      return clone(profiles);
    },
    getElderData: function (id) {
      var data = elderData[id] || elderData.ba_noi;
      var copy = clone(data);
      copy.today = todayKey();
      copy.lastCheck = isoMinutesAgo(5);
      copy.lastUpdate = new Date().toISOString();
      return copy;
    },
    getContacts: function (id) {
      var profile = profiles.filter(function (item) {
        return item.id === id;
      })[0];
      return clone((profile && profile.contacts) || []);
    }
  };
})(window);
