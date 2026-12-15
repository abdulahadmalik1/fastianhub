// FAST Islamabad's timetable abbreviates course names. Only abbreviations we are
// sure of are expanded; anything else is shown exactly as the sheet writes it.

const names: Record<string, string> = {
  'pf': 'Programming Fundamentals',
  'calculus': 'Calculus and Analytical Geometry',
  'iict': 'Introduction to Information and Communication Technology',
  'func eng': 'Functional English',
  'ideology of pak': 'Ideology and Constitution of Pakistan',
  'islamic': 'Islamic Studies',
  'pak studies': 'Pakistan Studies',
  'oop': 'Object Oriented Programming',
  'dld': 'Digital Logic Design',
  'discrete': 'Discrete Structures',
  'data st': 'Data Structures',
  'coal': 'Computer Organization and Assembly Language',
  'la': 'Linear Algebra',
  'sda': 'Software Design and Analysis',
  'os': 'Operating Systems',
  'db': 'Database Systems',
  'algo': 'Design and Analysis of Algorithms',
  'comp net': 'Computer Networks',
  'ai': 'Artificial Intelligence',
  'ml': 'Machine Learning',
  'deep learn': 'Deep Learning',
  'tbw': 'Technical and Business Writing',
  'ppit': 'Professional Practices in IT',
  'info sec': 'Information Security',
  'cloud comp': 'Cloud Computing',
  'pdc': 'Parallel and Distributed Computing',
  'hci': 'Human Computer Interaction',
  'web prog': 'Web Programming',
  'smd': 'Software for Mobile Devices',
  's/w const': 'Software Construction and Development',
  's/w quality engg': 'Software Quality Engineering',
  's/w re-engg': 'Software Re-Engineering',
  'intro to se': 'Introduction to Software Engineering',
  'fund of spm': 'Fundamentals of Software Project Management',
  'prog for ai': 'Programming for Artificial Intelligence',
  'intro to ds': 'Introduction to Data Science',
  'data ware & bi': 'Data Warehousing and Business Intelligence',
  'info ret & text mining': 'Information Retrieval and Text Mining',
  'nlp': 'Natural Language Processing',
  'gen ai': 'Generative AI',
  'info assur': 'Information Assurance',
  'vulnerability asses.': 'Vulnerability Assessment',
  'comp arch': 'Computer Architecture',
  'edge comp': 'Edge Computing',
  'ap': 'Applied Physics',
  'fund of cv': 'Fundamentals of Computer Vision',
  'fund of data vis': 'Fundamentals of Data Visualization',
  'app comp vision': 'Applied Computer Vision',
  'found of ai': 'Foundations of Artificial Intelligence',
  'stat modeling': 'Statistical Modeling',
  'uhq': 'Understanding of Holy Quran',
};

const key = (abbr: string) => abbr.toLowerCase().replace(/\s+/g, ' ').trim();

/** "Data St Lab" → "Data Structures Lab"; unknown names come back unchanged. */
export function fullCourseName(abbr: string) {
  const clean = abbr.replace(/\s+/g, ' ').trim();
  const lab = clean.match(/^(.*?)\s+lab$/i);
  if (lab && names[key(lab[1])]) return `${names[key(lab[1])]} Lab`;
  return names[key(clean)] ?? clean;
}
