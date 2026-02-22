const crypto = require('crypto');
const { AccessCode } = require('../models');

// Generate single access code
const generateAccessCode = () => {
  return crypto.randomBytes(6).toString('hex').toUpperCase();
};

// Generate multiple unique codes
exports.generateUniqueCodes = async (quantity, examType, expiryDays = 365) => {
  const codes = [];
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiryDays);

  for (let i = 0; i < quantity; i++) {
    let code = generateAccessCode();
    
    // Ensure uniqueness
    let exists = await AccessCode.findOne({ where: { code } });
    while (exists) {
      code = generateAccessCode();
      exists = await AccessCode.findOne({ where: { code } });
    }
    
    codes.push({
      code,
      examType,
      status: 'unused',
      expiresAt
    });
  }

  return codes;
};

// Generate temporary password
exports.generateTempPassword = () => {
  const length = 10;
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length));
  }
  
  return password;
};

// Generate verification token
exports.generateToken = () => {
  return crypto.randomBytes(32).toString('hex');
};