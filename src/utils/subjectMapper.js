/**
 * Maps frontend subject names to API-compatible subject slugs
 * Based on ALOC API supported subjects list:
 * english, mathematics, commerce, accounting, biology, physics, chemistry, 
 * englishlit, government, crk, geography, economics, irk, civiledu, 
 * insurance, currentaffairs, history
 */
const mapSubjectToAPI = (subjectName) => {
  if (!subjectName) return "";
  
  const lowerSubject = subjectName.toLowerCase().trim();
  
  // Exact mappings based on API documentation
  const mappings = {
    'english language': 'english',
    'english': 'english',
    'mathematics': 'mathematics',
    'maths': 'mathematics',
    'commerce': 'commerce',
    'accounting': 'accounting',
    'biology': 'biology',
    'physics': 'physics',
    'chemistry': 'chemistry',
    'literature in english': 'englishlit',
    'literature': 'englishlit',
    'englishlit': 'englishlit',
    'government': 'government',
    'christian religious knowledge': 'crk',
    'crk': 'crk',
    'geography': 'geography',
    'economics': 'economics',
    'islamic religious knowledge': 'irk',
    'irk': 'irk',
    'civic education': 'civiledu',
    'civiledu': 'civiledu',
    'insurance': 'insurance',
    'current affairs': 'currentaffairs',
    'history': 'history'
  };
  
  if (mappings[lowerSubject]) {
    return mappings[lowerSubject];
  }
  
  // Default fallback: remove spaces
  return lowerSubject.replace(/\s+/g, "");
};

module.exports = {
  mapSubjectToAPI
};
