const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Student = sequelize.define(
  "Student",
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
    fullName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    wallet: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.0,
    },
    studentId: {
      type: DataTypes.STRING,
    },
    grade: {
      type: DataTypes.STRING,
    },
    schoolId: {
      type: DataTypes.INTEGER,
      references: {
        model: "Schools",
        key: "id",
      },
      defaultValue: null,
    },
    accessSource: {
      type: DataTypes.ENUM("school", "individual"),
      defaultValue: "school",
    },
    avatar: {
      type: DataTypes.STRING,
    },
  },
  {
    timestamps: true,
    indexes: [{ fields: ["userId"] }, { fields: ["schoolId"] }],
  }
);

module.exports = Student;
