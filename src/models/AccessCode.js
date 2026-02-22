const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
// status, usedBy , usedAt
const AccessCode = sequelize.define(
  "AccessCode",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING(20),
      unique: true,
      allowNull: false,
    },
    examType: {
      type: DataTypes.ENUM("waec", "jamb", "both"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("unused", "used", "expired"),
      defaultValue: "unused",
    },
    usedBy: {
      type: DataTypes.INTEGER,
      references: {
        model: "Students",
        key: "id",
      },
    },
    usedAt: {
      type: DataTypes.DATE,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    timestamps: true,
    indexes: [{ fields: ["code"] }, { fields: ["status"] }],
  }
);

module.exports = AccessCode;
