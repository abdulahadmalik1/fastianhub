// Course pages: one entry per course across campuses. Folder names from
// data/pastPapers.json map to a canonical slug; unmapped folders get a slug
// from their own name. Edit names here, not in the generated data.
export type CourseDefinition = { name: string; abbr: string; code?: string; folders: string[] };

export const courseDefinitions: Record<string, CourseDefinition> = {
  'programming-fundamentals': { name: 'Programming Fundamentals', abbr: 'PF', code: 'CS1002', folders: ['PF','PF-Lab','PF Lab','Programming Fundamentals','Programming Fundamentals (PF)','Programming Fundamentals Lab'] },
  'object-oriented-programming': { name: 'Object Oriented Programming', abbr: 'OOP', code: 'CS1004', folders: ['OOP','OOP-Lab','OOP Lab','Object Oriented Programming','Object Oriented Programming (OOP)'] },
  'digital-logic-design': { name: 'Digital Logic Design', abbr: 'DLD', code: 'EE1005', folders: ['Digital Logic Design (DLD)','DLD-Lab','DLD','DLD Lab','Digital Logic Design'] },
  'data-structures': { name: 'Data Structures', abbr: 'DS', code: 'CS2001', folders: ['Data Structures','Data Structures Lab','Data Structures (DSA)'] },
  'computer-organization-and-assembly-language': { name: 'Computer Organization and Assembly Language', abbr: 'COAL', code: 'EE2003', folders: ['COAL','COAL-Lab','COAL Lab','Computer Organization & Assembly Language (COAL)'] },
  'database-systems': { name: 'Database Systems', abbr: 'DB', folders: ['Database Systems (DB)','Database Systems-Lab (DB-Lab)','DB','DB Lab','Database Systems'] },
  'operating-systems': { name: 'Operating Systems', abbr: 'OS', folders: ['Operating Systems (OS)','OS-Lab','OS','OS Lab','Operating Systems'] },
  'design-and-analysis-of-algorithms': { name: 'Design and Analysis of Algorithms', abbr: 'DAA / Algo', folders: ['Design & Analysis of Algorithms (Algo)','Analysis of Algorithms','Design and Analysis of Algorithms'] },
  'theory-of-automata': { name: 'Theory of Automata', abbr: 'TOA', folders: ['Theory of Automata'] },
  'computer-networks': { name: 'Computer Networks', abbr: 'CN', folders: ['Computer Networks (CNET)','Computer Networks Lab','Computer Networks'] },
  'artificial-intelligence': { name: 'Artificial Intelligence', abbr: 'AI', folders: ['AI Lab','Artificial Intelligence (AI)','Artificial Intelligence','Artificial Intelligence Lab'] },
  'compiler-construction': { name: 'Compiler Construction', abbr: 'CC', folders: ['Compiler Construction'] },
  'computer-architecture': { name: 'Computer Architecture', abbr: 'CA', folders: ['Computer Architecture'] },
  'numerical-computing': { name: 'Numerical Computing', abbr: 'NC', folders: ['Numerical Computing'] },
  'parallel-and-distributed-computing': { name: 'Parallel and Distributed Computing', abbr: 'PDC', folders: ['PDC','Parallel & Distributed Computing','Parallel and Distributed Computing'] },
  'software-engineering': { name: 'Software Engineering', abbr: 'SE', folders: ['Software Engineering (SE)','Software Engineering'] },
  'software-design-and-analysis': { name: 'Software Design and Analysis', abbr: 'SDA', folders: ['SDA','Software Design & Analysis (SDA)','Software Design and Analysis','SDA Lab','Software Design and Architecture','Software Design and Architecture Lab'] },
  'technical-and-business-writing': { name: 'Technical and Business Writing', abbr: 'TBW', folders: ['Technical and Business Writing (TBW)','Technical & Business Writing'] },
  'probability-and-statistics': { name: 'Probability and Statistics', abbr: 'P&S', folders: ['Probability and Statistics','Probability & Statistics','Probability'] },
  'calculus': { name: 'Calculus and Analytical Geometry', abbr: 'Calculus', code: 'MT1001', folders: ['Calculus','Calculus and Analytical Geometry'] },
  'multivariable-calculus': { name: 'Multivariable Calculus', abbr: 'MVC', folders: ['Multi Variable Calculus','MVC (Calculus-III)'] },
  'differential-equations': { name: 'Differential Equations', abbr: 'DE', folders: ['Differential Equations','Differential Equations (Cal-II)'] },
  'linear-algebra': { name: 'Linear Algebra', abbr: 'LA', folders: ['Linear Algebra'] },
  'discrete-structures': { name: 'Discrete Structures', abbr: '', folders: ['Discrete Structures'] },
  'applied-physics': { name: 'Applied Physics', abbr: 'AP', folders: ['Applied Physics (AP)','Applied Physics'] },
  'islamic-studies': { name: 'Islamic Studies', abbr: 'Islamiat', folders: ['Islamic Studies'] },
  'pakistan-studies': { name: 'Pakistan Studies', abbr: 'Pak Studies', folders: ['Pakistan Studies'] },
  'english-composition-and-comprehension': { name: 'English Composition and Comprehension', abbr: 'ECC', folders: ['Functional English','English Comprehension and Composition','English Comprehension Lab'] },
  'expository-writing': { name: 'Expository Writing', abbr: 'EW', folders: ['Expository Writing','Expository Writing Lab'] },
  'communication-and-presentation-skills': { name: 'Communication and Presentation Skills', abbr: 'CPS', folders: ['Communication and Presentation Skills','CPS','CPS Lab'] },
  'civics-and-community-engagement': { name: 'Civics and Community Engagement', abbr: 'Civics', folders: ['Civics and Community Service','Civics And Community Engagement','Community Service'] },
  'introduction-to-ict': { name: 'Introduction to Information and Communication Technology', abbr: 'ICT', folders: ['IICT','Information & Communication Tech (ICT) Lab'] },
  'information-security': { name: 'Information Security', abbr: 'IS / InfoSec', folders: ['Information Security (Info Sec)','Information Security','IS'] },
  'network-security': { name: 'Network Security', abbr: 'NS', folders: ['NS','Network & Cyber Security'] },
  'machine-learning': { name: 'Machine Learning', abbr: 'ML', folders: ['Machine Learning','Applied Machine Learning'] },
  'natural-language-processing': { name: 'Natural Language Processing', abbr: 'NLP', folders: ['Natural Language Processing (NLP)','NLP'] },
  'digital-image-processing': { name: 'Digital Image Processing', abbr: 'DIP', folders: ['Digital Image Processing (DIP)','Digital Image Processing'] },
  'computer-vision': { name: 'Computer Vision', abbr: 'CV', folders: ['Computer Vision'] },
  'cloud-computing': { name: 'Cloud Computing', abbr: '', folders: ['Cloud Computing'] },
  'deep-learning': { name: 'Deep Learning', abbr: 'DL', folders: ['Deep Learning','Deep Learning for Perceptron (DLP)','Deep Learning with Perception'] },
  'generative-ai': { name: 'Generative AI', abbr: 'GenAI', folders: ['Generative AI'] },
  'information-retrieval': { name: 'Information Retrieval', abbr: 'IR', folders: ['Information Retrieval','IR'] },
  'web-programming': { name: 'Web Programming', abbr: 'Web Dev', folders: ['Web Dev','Web Programming'] },
  'web-engineering': { name: 'Web Engineering', abbr: 'Web Eng', folders: ['Web Engineering','Web Engineering Lab'] },
  'software-for-mobile-devices': { name: 'Software for Mobile Devices', abbr: 'SMD', folders: ['Software for Mobile Devices','SMD'] },
  'professional-practices': { name: 'Professional Practices in IT', abbr: 'PP / PPIT', folders: ['Professional Practices in IT (PPIT)','Professional Practices in IT','PP'] },
  'software-construction-and-development': { name: 'Software Construction and Development', abbr: 'SCD', folders: ['SCD','SCD Lab'] },
  'software-quality-engineering': { name: 'Software Quality Engineering', abbr: 'SQE / SQA', folders: ['SQE','SQA'] },
  'software-testing': { name: 'Software Testing', abbr: 'ST', folders: ['Software Testing'] },
  'software-requirements-engineering': { name: 'Software Requirements Engineering', abbr: 'SRE', folders: ['Software Requirements Engineering'] },
  'software-project-management': { name: 'Software Project Management', abbr: 'SPM', folders: ['Fundamentals of SPM','SPM'] },
  'software-process-management-and-metrics': { name: 'Software Process Management and Metrics', abbr: 'SPMM', folders: ['Software Process Management and Metrics'] },
  'human-computer-interaction': { name: 'Human Computer Interaction', abbr: 'HCI', folders: ['HCI'] },
  'ui-ux-engineering': { name: 'User Experience Engineering', abbr: 'UI/UX', folders: ['User Experience Engineering (UI-UX)'] },
  'internet-of-things': { name: 'Internet of Things', abbr: 'IoT', folders: ['IOT','Intro to Internet of Things'] },
  'data-science': { name: 'Data Science', abbr: '', folders: ['Data Science','Intro to Data Science'] },
  'data-warehousing': { name: 'Data Warehousing and Data Mining', abbr: 'DW', folders: ['DW','Data Warehousing and Data Mining'] },
  'artificial-neural-networks': { name: 'Artificial Neural Networks', abbr: 'ANN', folders: ['Artificial Neural Networks (ANN)'] },
  'high-performance-computing': { name: 'High Performance Computing with GPUs', abbr: 'HPC', code: 'CS4110', folders: ['HPC - High Performance Computing with GPUs (CS4110)'] },
  'knowledge-representation-and-reasoning': { name: 'Knowledge Representation and Reasoning', abbr: 'KRR', folders: ['Knowledge Representation and Reasoning (KRR)'] },
  'theory-of-programming-languages': { name: 'Theory of Programming Languages', abbr: 'TPL', folders: ['TPL'] },
  'enterprise-information-systems': { name: 'Enterprise Information Systems', abbr: 'EIS', folders: ['EIS'] },
  'information-systems-engineering': { name: 'Information Systems Engineering', abbr: 'ISE', folders: ['ISE'] },
  'human-resource-management': { name: 'Human Resource Management', abbr: 'HRM', folders: ['HRM'] },
  'fundamentals-of-management': { name: 'Fundamentals of Management', abbr: 'FOM', folders: ['FOM'] },
  'computer-modeling-and-simulation': { name: 'Computer Modeling and Simulation', abbr: 'CMS', folders: ['Computer Modelling Simulation'] },
  'data-analysis-and-visualization': { name: 'Data Analysis and Visualization', abbr: 'DAV', folders: ['Data Analysis and Vizualization'] },
  'applied-artificial-intelligence': { name: 'Applied Artificial Intelligence', abbr: 'AAI', folders: ['Applied Artifical Intelligence'] },
  'blockchain-and-cryptocurrency': { name: 'Blockchain and Cryptocurrency', abbr: '', folders: ['Block Chain & Crypto'] },
  'software-engineering-technologies': { name: 'Software Engineering Technologies', abbr: 'SET', folders: ['SE Technologies'] },
  'advanced-operating-systems': { name: 'Advanced Operating Systems', abbr: 'AOS', folders: ['Advanced Operating System'] },
  'advanced-statistics': { name: 'Advanced Statistics', abbr: '', folders: ['Advanced Stats'] },
  'statistical-modeling': { name: 'Statistical Modeling', abbr: 'SM', folders: ['Statistical Modeling'] },
};

// Folders that are not a single course.
export const excludedCourseFolders = new Set(['Paper Bucket']);

const folderToSlug = new Map<string, string>();
for (const [slug, definition] of Object.entries(courseDefinitions)) for (const folder of definition.folders) folderToSlug.set(folder, slug);

// The course page slug for an archive folder; null for folders without a page.
export function courseSlugForFolder(folder: string): string | null {
  if (excludedCourseFolders.has(folder)) return null;
  return folderToSlug.get(folder) ?? folder.toLowerCase().replace(/&/g, 'and').replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
