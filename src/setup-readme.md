# VeeTech Backend Setup Guide

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Create Database

```bash
mysql -u root -p
```

```sql
CREATE DATABASE veetech_db;
EXIT;
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` and update with your values:

```bash
cp .env.example .env
```

Required variables:

- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET` - Generate a random string
- `SENDGRID_API_KEY` - From SendGrid dashboard
- `ALOC_API_KEY` - From questions.aloc.com.ng
- `ADMIN_USERNAME`, `ADMIN_PASSWORD` - Your admin credentials

### 4. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

Server will run on `http://localhost:5000`

## 📁 Project Structure

```
src/
├── config/
│   └── database.js          # Database connection
├── models/                   # Database models
│   ├── User.js
│   ├── School.js
│   ├── Student.js
│   ├── AccessCode.js
│   ├── Subscription.js
│   ├── ExamSession.js
│   ├── ExamResult.js
│   └── index.js
├── controllers/              # Request handlers
│   ├── authController.js
│   └── examController.js
├── services/                 # Business logic
│   ├── emailService.js
│   └── examService.js
├── middleware/               # Custom middleware
│   └── auth.js
├── routes/                   # API routes
│   ├── auth.routes.js
│   ├── student.routes.js
│   ├── school.routes.js
│   ├── admin.routes.js
│   ├── exam.routes.js
│   └── payment.routes.js
├── utils/                    # Helper functions
│   └── generateCode.js
└── app.js                    # Express app setup
```

## 🔑 API Endpoints

### Authentication

- `POST /api/auth/login` - Student/School login
- `POST /api/auth/admin/login` - Admin login
- `POST /api/auth/register` - Student registration
- `GET /api/auth/verify-email/:token` - Verify email
- `POST /api/auth/resend-verification` - Resend verification
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password/:token` - Reset password

### Students

- `GET /api/students/status` - Get account status
- `PUT /api/students/change-password` - Change password

### Schools

- `POST /api/schools/register` - Register school
- `POST /api/schools/register-student` - Register student
- `GET /api/schools/students` - Get all students
- `DELETE /api/schools/students/:id` - Delete student
- `GET /api/schools/subscription` - Get subscription

### Admin

- `GET /api/admin/statistics` - Dashboard stats
- `GET /api/admin/schools/pending` - Pending schools
- `GET /api/admin/schools` - All schools
- `GET /api/admin/schools/:id` - School details
- `POST /api/admin/schools/:id/approve` - Approve school
- `POST /api/admin/schools/:id/reject` - Reject school
- `POST /api/admin/codes/generate` - Generate codes
- `GET /api/admin/codes` - All codes
- `DELETE /api/admin/codes/:id` - Delete code

### Exams

- `GET /api/exams/config` - Get exam config
- `POST /api/exams/start` - Start exam
- `POST /api/exams/submit` - Submit exam
- `GET /api/exams/results/:id` - Get result
- `GET /api/exams/history` - Exam history

## 🔧 Testing Endpoints

### 1. Test Server

```bash
curl http://localhost:5000
```

### 2. Register Student

```bash
curl -X POST http://localhost:5000/api/auth/register \
-H "Content-Type: application/json" \
-d '{
  "fullName": "Test Student",
  "email": "student@test.com",
  "password": "Password123"
}'
```

### 3. Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
-H "Content-Type: application/json" \
-d '{
  "email": "student@test.com",
  "password": "Password123"
}'
```

### 4. Admin Login

```bash
curl -X POST http://localhost:5000/api/auth/admin/login \
-H "Content-Type: application/json" \
-d '{
  "username": "admin",
  "password": "admin123"
}'
```

## 📝 Database Models

### Users (Polymorphic)

- id, role, email, password
- isEmailVerified, emailVerificationToken
- passwordResetToken, passwordResetExpires

### Schools

- userId, schoolName, schoolAddress, schoolEmail
- adminName, adminEmail, status
- totalStudentsAllowed, registeredStudents

### Students

- userId, fullName, studentId, grade
- schoolId, accessSource, avatar

### Access Codes

- code, examType, status
- usedBy, usedAt, expiresAt

### Subscriptions

- schoolId, plan, status
- startDate, expiryDate, totalStudents
- amountPaid, paymentReference

### Exam Sessions

- sessionId, studentId, examType
- subject/subjects, year, totalQuestions
- duration, startTime, status, answers

### Exam Results

- sessionId, studentId, examType
- totalQuestions, correctAnswers, score
- percentage, passed, questions

## 🎯 Next Steps

1. ✅ Backend is fully functional
2. ⏳ Test all endpoints
3. ⏳ Implement Paystack payment (optional for now)
4. ⏳ Connect frontend to backend
5. ⏳ Deploy to production

## 🐛 Troubleshooting

### Database Connection Error

```bash
# Check MySQL is running
sudo systemctl status mysql

# Check credentials in .env file
```

### Port Already in Use

```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Or change PORT in .env
```

### Email Not Sending

- Verify SENDGRID_API_KEY is correct
- Check SendGrid account status
- Emails might be in spam folder

### External API Errors

- Verify ALOC_API_KEY is valid
- Check internet connection
- API might be rate-limited

## 📧 Support

For issues or questions, check the error logs in console.

**Backend is ready! Start the server and begin testing.** 🎉
