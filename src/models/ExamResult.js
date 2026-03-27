const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ExamResult = sequelize.define('ExamResult', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  sessionId: {
    type: DataTypes.STRING(100),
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
  schoolId: {
    type: DataTypes.INTEGER,
    references: {
      model: 'Schools',
      key: 'id'
    },
    defaultValue: null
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
  correctAnswers: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  wrongAnswers: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  unanswered: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  score: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  percentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false
  },
  passed: {
    type: DataTypes.BOOLEAN,
    allowNull: false
  },
  timeTaken: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  answers: {
    type: DataTypes.JSON
  },
  questions: {
    type: DataTypes.JSON
  },
  completedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  timestamps: false,
  indexes: [
    { fields: ['studentId'] },
    { fields: ['examType'] },
    { fields: ['completedAt'] }
  ]
});

module.exports = ExamResult;
