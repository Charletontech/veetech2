const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const School = sequelize.define(
  "School",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Users",
        key: "id",
      },
    },
    wallet: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.0,
    },
    schoolName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    schoolAddress: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    schoolEmail: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    schoolPhone: {
      type: DataTypes.STRING,
    },
    schoolLogo: {
      type: DataTypes.STRING,
    },
    adminName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    adminEmail: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    adminPhone: {
      type: DataTypes.STRING,
    },
    status: {
      type: DataTypes.ENUM("pending", "approved", "rejected", "suspended"),
      defaultValue: "pending",
    },
    rejectionReason: {
      type: DataTypes.TEXT,
    },
    totalStudentsAllowed: {
      type: DataTypes.INTEGER,
      defaultValue: 500,
    },
    registeredStudents: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  },
  {
    timestamps: true,
    indexes: [{ fields: ["userId"] }, { fields: ["status"] }],
  }
);

module.exports = School;
