const User = require("./User");
const School = require("./School");
const Student = require("./Student");
const AccessCode = require("./AccessCode");
const Subscription = require("./Subscription");
const ExamSession = require("./ExamSession");
const ExamResult = require("./ExamResult");
const StudentSubscriptions = require("./StudentSubscriptions");
const Payment = require("./Payment");

// Define relationships
User.hasOne(School, { foreignKey: "userId", onDelete: "CASCADE" });
School.belongsTo(User, { foreignKey: "userId" });

User.hasOne(Student, { foreignKey: "userId", onDelete: "CASCADE" });
Student.belongsTo(User, { foreignKey: "userId" });

School.hasMany(Student, { foreignKey: "schoolId", onDelete: "SET NULL" });
Student.belongsTo(School, { foreignKey: "schoolId" });

School.hasMany(Subscription, { foreignKey: "schoolId", onDelete: "CASCADE" });
Subscription.belongsTo(School, { foreignKey: "schoolId" });

Student.hasMany(AccessCode, { foreignKey: "usedBy", onDelete: "SET NULL" });
AccessCode.belongsTo(Student, { foreignKey: "usedBy" });

Student.hasMany(ExamSession, { foreignKey: "studentId", onDelete: "CASCADE" });
ExamSession.belongsTo(Student, { foreignKey: "studentId" });

Student.hasMany(ExamResult, { foreignKey: "studentId", onDelete: "CASCADE" });
ExamResult.belongsTo(Student, { foreignKey: "studentId" });

School.hasMany(ExamResult, { foreignKey: "schoolId", onDelete: "SET NULL" });
ExamResult.belongsTo(School, { foreignKey: "schoolId" });

Student.hasMany(StudentSubscriptions, {
  foreignKey: "studentId",
  onDelete: "CASCADE",
});
StudentSubscriptions.belongsTo(Student, { foreignKey: "studentId" });

module.exports = {
  User,
  School,
  Student,
  AccessCode,
  Subscription,
  ExamSession,
  ExamResult,
  StudentSubscriptions,
  Payment,
};
