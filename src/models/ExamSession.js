const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ExamSession = sequelize.define('ExamSession', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sessionId: {
    type: DataTypes.STRING(100),
    unique: true,
    allowNull: false
  },
  studentId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'Students',
      key: 'id'
    }
  },
  examType: {
    type: DataTypes.ENUM('waec', 'jamb'),
    allowNull: false
  },
  subject: {
    type: DataTypes.STRING(50)
  },
  subjects: {
    type: DataTypes.JSON
  },
  year: {
    type: DataTypes.STRING(4),
    allowNull: false
  },
  totalQuestions: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  duration: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  startTime: {
    type: DataTypes.DATE,
    allowNull: false
  },
  endTime: {
    type: DataTypes.DATE
  },
  status: {
    type: DataTypes.ENUM('active', 'completed', 'expired'),
    defaultValue: 'active'
  },
  answers: {
    type: DataTypes.JSON,
    defaultValue: {}
  },
  timeRemaining: {
    type: DataTypes.INTEGER
  }
}, {
  timestamps: true,
  indexes: [
    { fields: ['sessionId'] },
    { fields: ['studentId'] },
    { fields: ['status'] }
  ]
});

module.exports = ExamSession;
