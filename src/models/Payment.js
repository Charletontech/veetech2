const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Payment = sequelize.define(
  "Payment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    reference: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0.0,
    },
    paymentType: {
      type: DataTypes.STRING,
    },
    studentId: {
      type: DataTypes.INTEGER,
    },
    schoolId: {
      type: DataTypes.INTEGER,
    },
    status: {
      type: DataTypes.ENUM("pending", "processed"),
      defaultValue: "pending",
    },
    metadata: {
      type: DataTypes.JSON,
    },
  },
  {
    timestamps: true,
    indexes: [{ fields: ["reference"] }],
  },
);

module.exports = Payment;
