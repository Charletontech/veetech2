const axios = require("axios");

const API_BASE_URL = "https://questions.aloc.com.ng/api/v2";
const API_KEY = process.env.ALOC_API_KEY;

if (!API_KEY) {
  console.warn(
    "ALOC_API_KEY is not set. External exam API requests will fail."
  );
}

// Sanitize HTML content
const sanitizeHTML = (html) => {
  if (!html) return "";
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/on\w+='[^']*'/gi, "");
};

// Transform external API question to internal format
const transformQuestion = (externalQuestion) => {
  return {
    id: externalQuestion.id,
    question: sanitizeHTML(externalQuestion.question),
    options: [
      externalQuestion.option.a,
      externalQuestion.option.b,
      externalQuestion.option.c,
      externalQuestion.option.d,
      // Skip option.e (always duplicate of d)
    ],
    correctAnswer: externalQuestion.answer,
    explanation: sanitizeHTML(externalQuestion.solution || ""),
    image: externalQuestion.image || null,
    section: sanitizeHTML(externalQuestion.section || ""),
    year: externalQuestion.examyear,
  };
};

// Get WAEC questions (single subject)
exports.getWAECQuestions = async (subject, year, count = 50) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/m/${count}`, {
      params: {
        subject,
        year,
        random: false,
      },
      headers: {
        AccessToken: API_KEY,
      },
    });

    if (response.data && response.data.data) {
      return response.data.data.map(transformQuestion);
    }

    throw new Error("Invalid response from external API");
  } catch (error) {
    console.error("Error fetching WAEC questions:", error.message);
    throw new Error("Failed to fetch exam questions");
  }
};

// Get JAMB questions (4 subjects)
exports.getJAMBQuestions = async (subjects, year, countPerSubject = 40) => {
  try {
    const params = {
      number: countPerSubject,
    };

    // Add subjects to params
    subjects.forEach((subject, index) => {
      params[`subject${index + 1}`] = subject;
    });

    const response = await axios.get(`${API_BASE_URL}/q-subjects-group`, {
      params,
      headers: {
        AccessToken: API_KEY,
      },
    });

    if (response.data && response.data.data) {
      const result = {};

      // Transform each subject's questions
      Object.keys(response.data.data).forEach((subjectKey) => {
        const subjectData = response.data.data[subjectKey];
        result[subjectData.subject] = subjectData.data.map(transformQuestion);
      });

      return result;
    }

    throw new Error("Invalid response from external API");
  } catch (error) {
    console.error("Error fetching JAMB questions:", error.message);
    throw new Error("Failed to fetch exam questions");
  }
};

// Get exam configuration
exports.getExamConfig = (examType) => {
  const configs = {
    waec: {
      name: "WAEC",
      fullName: "West African Examinations Council",
      questionsPerSubject: 50,
      duration: 45, // minutes
      subjects: [
        "english",
        "mathematics",
        "physics",
        "chemistry",
        "biology",
        "economics",
        "government",
        "literature",
        "geography",
        "commerce",
      ],
    },
    jamb: {
      name: "JAMB",
      fullName: "Joint Admissions and Matriculation Board",
      questionsPerSubject: 40,
      totalSubjects: 4,
      totalQuestions: 160,
      duration: 75, // minutes
      subjects: [
        "english",
        "mathematics",
        "physics",
        "chemistry",
        "biology",
        "economics",
        "commerce",
        "accounting",
        "government",
        "literature",
        "crk",
        "geography",
      ],
      requiredSubjects: ["english"],
    },
  };

  return configs[examType] || null;
};

// Available years for exams
exports.getAvailableYears = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = 2000; year <= currentYear; year++) {
    years.push(year.toString());
  }
  return years;
};
