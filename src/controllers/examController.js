const { v4: uuidv4 } = require("uuid");
const {
  ExamSession,
  ExamResult,
  Student,
  School,
  Subscription,
  AccessCode,
  User,
} = require("../models");
const examService = require("../services/examService");
const checkStudentSubscription = require("../utils/checkStudentSubscription");
const { mapSubjectToAPI } = require("../utils/subjectMapper");
const { Op } = require("sequelize");

const maskEmail = (email = "") => {
  const [localPart, domain] = String(email).split("@");

  if (!localPart || !domain) {
    return "";
  }

  if (localPart.length <= 2) {
    return `${localPart[0] || ""}***@${domain}`;
  }

  return `${localPart.slice(0, 2)}${"*".repeat(
    Math.max(localPart.length - 2, 3)
  )}@${domain}`;
};

// Check if student has access to exam
const checkStudentAccess = async (studentId, examType) => {
  const student = await Student.findByPk(studentId, {
    include: [
      {
        model: School,
        include: [Subscription],
      },
    ],
  });

  // Check school subscription
  if (student.schoolId && student.School) {
    const activeSubscription = student.School.Subscriptions.find(
      (sub) => sub.status === "active" && new Date(sub.expiryDate) > new Date()
    );

    if (activeSubscription) {
      return true;
    }
  }
};

// @desc    Get exam configuration
// @route   GET /api/exams/config
// @access  Private
exports.getExamConfig = async (req, res, next) => {
  try {
    const { type } = req.query;

    if (!type || !["waec", "jamb"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Valid exam type is required (waec or jamb)",
      });
    }

    const config = examService.getExamConfig(type);
    const availableYears = examService.getAvailableYears();

    res.status(200).json({
      success: true,
      config: {
        ...config,
        availableYears,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Start exam session
// @route   POST /api/exams/start
// @access  Private (Student)
exports.startExam = async (req, res, next) => {
  let usedAccessCode = null;
  try {
    const { examType, subject, subjects, year } = req.body;

    // Validate exam type and subjects FIRST before any access code processing
    if (examType === "waec" && !subject) {
      return res.status(400).json({
        success: false,
        message: "Subject is required for WAEC exam",
      });
    }

    if (examType === "jamb") {
      if (!subjects || !Array.isArray(subjects) || subjects.length !== 4) {
        return res.status(400).json({
          success: false,
          message: "Exactly 4 subjects are required for JAMB exam",
        });
      }

      // Validate that English is included (required for JAMB)
      const hasEnglish = subjects.some((s) =>
        s.toLowerCase().includes("english")
      );

      if (!hasEnglish) {
        return res.status(400).json({
          success: false,
          message: "English Language is mandatory for JAMB exam",
        });
      }
    }

    // Get student
    const student = await Student.findOne({ where: { userId: req.user.id } });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    // check student access
    if (student.accessSource === "individual") {
      const accessCodeProvided = req.body.accessCode || null;
      var isSubscribed = await checkStudentSubscription(student.id);
      if (!isSubscribed && !accessCodeProvided) {
        return res.status(403).json({
          success: false,
          message:
            "You do not have an active subscription, therefore you would need an ACCESS CODE to take this exam.",
        });
      }

      // validate access code
      if (accessCodeProvided) {
        const accessCode = await AccessCode.findOne({
          where: {
            code: accessCodeProvided,
            status: "unused",
            examType: ["both", examType],
            expiresAt: { [Op.gt]: new Date() },
          },
        });

        console.log("new ACCESS CODE", accessCode);

        if (!accessCode) {
          return res.status(403).json({
            success: false,
            message: "Invalid or unauthorized access code provided.",
          });
        }

        // mark access code as used
        // Save original usedBy to restore if needed (it might be assigned to student already if purchased)
        const originalUsedBy = accessCode.usedBy;
        await accessCode.update({
          status: "used",
          usedBy: student.id,
          usedAt: new Date(),
        });
        usedAccessCode = accessCode;
        usedAccessCode._originalUsedBy = originalUsedBy;
      }
    }

    // for school students
    if (student.accessSource === "school") {
      // Check if student has access
      const hasAccess = await checkStudentAccess(student.id, examType);

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          message:
            "You do not have access to this exam. Please purchase an access code or contact your school.",
        });
      }
    }

    // Fetch questions from external API
    let questions;
    let totalQuestions;
    let duration;
    const examYear = year || new Date().getFullYear();

    if (examType === "waec") {
      const sanitizedSubject = mapSubjectToAPI(subject);
      questions = await examService.getWAECQuestions(
        sanitizedSubject,
        examYear,
        50
      );
      totalQuestions = 50;
      duration = 45;
    } else {
      // For JAMB, convert subject names to API-compatible slugs
      const subjectsForAPI = subjects.map((s) => mapSubjectToAPI(s));

      const questionsObject = await examService.getJAMBQuestions(
        subjectsForAPI,
        examYear,
        40
      );

      // Return questions as object organized by subject
      questions = questionsObject;
      totalQuestions = 160;
      duration = 75;
    }

    // Create exam session
    const sessionId = uuidv4();
    const startTime = new Date();

    await ExamSession.create({
      sessionId,
      studentId: student.id,
      examType,
      subject: examType === "waec" ? subject : null,
      subjects: examType === "jamb" ? JSON.stringify(subjects) : null,
      year: examYear,
      totalQuestions,
      duration,
      startTime,
      timeRemaining: duration * 60, // in seconds
      status: "active",
    });

    res.status(201).json({
      success: true,
      message: "Exam session started successfully",
      sessionId,
      examConfig: {
        examType,
        subject: examType === "waec" ? subject : undefined,
        subjects: examType === "jamb" ? subjects : undefined,
        totalQuestions,
        duration,
        startTime,
      },
      questions,
    });
  } catch (error) {
    console.error("Start exam error:", error);

    // Revert access code if it was marked as used but exam failed to start
    if (usedAccessCode) {
      try {
        await usedAccessCode.update({
          status: "unused",
          usedBy: usedAccessCode._originalUsedBy || null,
          usedAt: null,
        });
        console.log("Reverted access code status due to start failure");
      } catch (revertError) {
        console.error("CRITICAL: Failed to revert access code status:", revertError);
      }
    }

    next(error);
  }
};

// @desc    Submit exam
// @route   POST /api/exams/submit
// @access  Private (Student)
exports.submitExam = async (req, res, next) => {
  try {
    const {
      sessionId,
      examType,
      subject,
      subjects,
      answers,
      questions,
      timeTaken,
    } = req.body;

    // Get student
    const student = await Student.findOne({ where: { userId: req.user.id } });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found",
      });
    }

    // Validate that questions were sent
    if (!questions || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Questions data is required for exam submission",
      });
    }

    // Find exam session (optional - for validation)
    let session = null;
    if (sessionId) {
      session = await ExamSession.findOne({
        where: { sessionId, status: "active" },
      });

      if (session && session.studentId !== student.id) {
        return res.status(403).json({
          success: false,
          message: "Unauthorized access to this exam session",
        });
      }
    }

    // ✅ USE THE QUESTIONS SENT FROM THE FRONTEND
    // These are the EXACT questions the student answered
    console.log(`Processing ${questions.length} questions for marking`);

    // Determine total questions based on exam type
    let totalQuestions = questions.length;

    // Calculate results using the SUBMITTED questions
    let correctAnswers = 0;
    let wrongAnswers = 0;
    let unanswered = 0;

    const questionsWithAnswers = questions.map((q, index) => {
      const userAnswer = answers[index.toString()];

      // Get correct answer from the question object
      // Handle both formats: q.correctAnswer or q.answer
      let correctAnswer = q.correctAnswer || q.answer;
      if (correctAnswer && typeof correctAnswer === "string") {
        correctAnswer = correctAnswer.toLowerCase();
      }

      // Convert user answer from index to letter if needed (0=a, 1=b, 2=c, 3=d)
      let userAnswerLetter = userAnswer;
      if (typeof userAnswer === "number") {
        userAnswerLetter = String.fromCharCode(97 + userAnswer); // 97 is 'a'
      }

      // Check if answer is correct
      const isCorrect =
        userAnswerLetter && userAnswerLetter.toLowerCase() === correctAnswer;

      // Count results
      if (!userAnswer && userAnswer !== 0) {
        unanswered++;
      } else if (isCorrect) {
        correctAnswers++;
      } else {
        wrongAnswers++;
      }

      // Return question with user's answer and correctness indicator
      return {
        id: q.id,
        question: q.question,
        options:
          q.options ||
          [q.option?.a, q.option?.b, q.option?.c, q.option?.d].filter(Boolean),
        correctAnswer: correctAnswer,
        userAnswer: userAnswerLetter || null,
        isCorrect,
        explanation: q.explanation || q.solution || null,
        section: q.section || null,
        year: q.year || q.examyear || null,
      };
    });

    const score = correctAnswers;
    const percentage = ((correctAnswers / totalQuestions) * 100).toFixed(2);
    const passed = percentage >= 50;

    console.log(
      `Exam Results: ${correctAnswers}/${totalQuestions} correct (${percentage}%)`
    );

    // Update or mark session as completed
    if (session) {
      session.status = "completed";
      session.endTime = new Date();
      session.answers = JSON.stringify(answers);
      await session.save();
    }

    // Create result record
    const result = await ExamResult.create({
      sessionId: sessionId || uuidv4(),
      studentId: student.id,
      schoolId: student.schoolId || null,
      examType,
      subject: examType === "waec" ? subject : null,
      subjects: examType === "jamb" ? JSON.stringify(subjects) : null,
      year: new Date().getFullYear(),
      totalQuestions,
      correctAnswers,
      wrongAnswers,
      unanswered,
      score,
      percentage,
      passed,
      timeTaken: timeTaken || 0,
      answers: JSON.stringify(answers),
      questions: JSON.stringify(questionsWithAnswers),
      completedAt: new Date(),
    });

    res.status(200).json({
      success: true,
      message: "Exam submitted successfully",
      result: {
        resultId: result.id,
        examType: result.examType,
        subject: result.subject,
        subjects: result.subjects ? JSON.parse(result.subjects) : null,
        totalQuestions: result.totalQuestions,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        unanswered: result.unanswered,
        score: result.score,
        percentage: parseFloat(result.percentage),
        passed: result.passed,
        timeTaken: result.timeTaken,
        completedAt: result.createdAt,
        questions: questionsWithAnswers, // Return as array, not JSON string
      },
    });
  } catch (error) {
    console.error("Submit exam error:", error);
    next(error);
  }
};

// @desc    Get exam result
// @route   GET /api/exams/results/:id
// @access  Private (Student)
exports.getResult = async (req, res, next) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne({ where: { userId: req.user.id } });

    const result = await ExamResult.findOne({
      where: {
        id,
        studentId: student.id,
      },
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Result not found",
      });
    }

    res.status(200).json({
      success: true,
      result: {
        id: result.id,
        examType: result.examType,
        subject: result.subject,
        subjects: result.subjects ? JSON.parse(result.subjects) : null,
        year: result.year,
        score: result.score,
        percentage: parseFloat(result.percentage),
        passed: result.passed,
        totalQuestions: result.totalQuestions,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        unanswered: result.unanswered,
        timeTaken: result.timeTaken,
        completedAt: result.createdAt,
        questions: result.questions ? JSON.parse(result.questions) : [],
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get exam history
// @route   GET /api/exams/history
// @access  Private (Student)
exports.getHistory = async (req, res, next) => {
  try {
    const student = await Student.findOne({ where: { userId: req.user.id } });

    const results = await ExamResult.findAll({
      where: { studentId: student.id },
      order: [["createdAt", "DESC"]],
      limit: 50,
      attributes: [
        "id",
        "examType",
        "subject",
        "subjects",
        "year",
        "score",
        "percentage",
        "passed",
        "totalQuestions",
        "correctAnswers",
        "createdAt",
      ],
    });

    res.status(200).json({
      success: true,
      data: results.map((r) => ({
        id: r.id,
        examType: r.examType,
        subject: r.subject,
        subjects: r.subjects ? JSON.parse(r.subjects) : null,
        year: r.year,
        score: r.score,
        percentage: parseFloat(r.percentage),
        passed: r.passed,
        totalQuestions: r.totalQuestions,
        correctAnswers: r.correctAnswers,
        completedAt: r.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get public leaderboard
// @route   GET /api/exams/leaderboard
// @access  Public
exports.getLeaderboard = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 20);
    const days = Math.min(parseInt(req.query.days, 10) || 30, 90);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const recentResults = await ExamResult.findAll({
      where: {
        completedAt: {
          [Op.gte]: startDate,
        },
      },
      include: [
        {
          model: Student,
          required: true,
          attributes: ["id", "fullName", "studentId", "grade", "schoolId"],
          include: [
            {
              model: User,
              required: true,
              attributes: ["email"],
            },
            {
              model: School,
              required: false,
              attributes: ["schoolName"],
            },
          ],
        },
      ],
      order: [
        ["percentage", "DESC"],
        ["score", "DESC"],
        ["timeTaken", "ASC"],
        ["completedAt", "ASC"],
        ["id", "ASC"],
      ],
    });

    const seenStudents = new Set();
    const leaderboard = [];

    for (const result of recentResults) {
      if (!result.Student || seenStudents.has(result.studentId)) {
        continue;
      }

      seenStudents.add(result.studentId);

      if (leaderboard.length < limit) {
        leaderboard.push({
          position: leaderboard.length + 1,
          studentId: result.Student.id,
          fullName: result.Student.fullName,
          email: maskEmail(result.Student.User.email),
          grade: result.Student.grade,
          studentCode: result.Student.studentId,
          schoolName: result.Student.School?.schoolName || "Independent Student",
          examType: result.examType,
          subject: result.subject,
          subjects: Array.isArray(result.subjects)
            ? result.subjects
            : result.subjects
              ? JSON.parse(result.subjects)
              : null,
          score: result.score,
          totalQuestions: result.totalQuestions,
          percentage: parseFloat(result.percentage),
          timeTaken: result.timeTaken,
          completedAt: result.completedAt,
        });
      }
    }

    res.status(200).json({
      success: true,
      meta: {
        periodDays: days,
        limit,
        generatedAt: new Date(),
        totalQualifiedStudents: seenStudents.size,
      },
      data: leaderboard,
    });
  } catch (error) {
    next(error);
  }
};
