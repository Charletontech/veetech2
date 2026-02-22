const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const StudentSubscriptions = sequelize.define(
  "student_subscriptions",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "Students",
        key: "id",
      },
    },
    plan: {
      type: DataTypes.ENUM("monthly", "per_term", "annual"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "expired", "cancelled"),
      defaultValue: "active",
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    expiryDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    amountPaid: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    paymentReference: {
      type: DataTypes.STRING,
      defaultValue: null,
    },
    autoRenew: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    timestamps: true,
    indexes: [
      { fields: ["studentId"] },
      { fields: ["status"] },
      { fields: ["expiryDate"] },
    ],
  }
);

module.exports = StudentSubscriptions;
