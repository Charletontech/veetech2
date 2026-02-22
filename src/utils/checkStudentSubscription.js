const { StudentSubscriptions } = require("../models");

async function checkStudentSubscription(studentId) {
  const hasSubscription = await StudentSubscriptions.findOne({
    where: {
      studentId,
      status: "active",
    },
  });

  if (hasSubscription) {
    return new Date(hasSubscription.expiryDate) > new Date() ? true : false;
  } else {
    return false;
  }
}
module.exports = checkStudentSubscription;
