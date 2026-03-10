
console.log('Server script starting...');
import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import Database from 'better-sqlite3';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from "@google/genai";
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import Papa from 'papaparse';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.get('/health', (req, res) => res.send('OK'));

let db: Database.Database;
try {
  db = new Database('sentinel.db');
  db.pragma('foreign_keys = ON');
  console.log('Database initialized');
} catch (err) {
  console.error('Failed to initialize database:', err);
  // Fallback to in-memory if file fails
  db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  console.log('Using in-memory database fallback');
}
let aiInstance: GoogleGenAI | null = null;
function getAI() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not defined');
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE,
    department_id TEXT,
    FOREIGN KEY(department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    email TEXT UNIQUE,
    role TEXT, -- 'STUDENT', 'FACULTY', 'PRINCIPAL', 'STAFF', 'HOD'
    points INTEGER DEFAULT 0,
    streak INTEGER DEFAULT 0,
    class_id TEXT,
    department_id TEXT,
    phone TEXT,
    FOREIGN KEY(class_id) REFERENCES classes(id),
    FOREIGN KEY(department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS class_requests (
    id TEXT PRIMARY KEY,
    faculty_id TEXT,
    name TEXT,
    department_id TEXT,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(faculty_id) REFERENCES users(id),
    FOREIGN KEY(department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS publications (
    id TEXT PRIMARY KEY,
    title TEXT,
    authors TEXT,
    journal TEXT,
    year INTEGER,
    link TEXT,
    department_id TEXT,
    FOREIGN KEY(department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    name TEXT,
    code TEXT,
    faculty_id TEXT,
    class_id TEXT,
    FOREIGN KEY(faculty_id) REFERENCES users(id),
    FOREIGN KEY(class_id) REFERENCES classes(id)
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    course_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT, -- 'PRESENT', 'ABSENT', 'ON_DUTY'
    location_lat REAL,
    location_lng REAL,
    FOREIGN KEY(student_id) REFERENCES users(id),
    FOREIGN KEY(course_id) REFERENCES courses(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    sender_id TEXT,
    receiver_id TEXT, -- NULL for global/class messages
    content TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    type TEXT, -- 'GLOBAL', 'PRIVATE', 'CLASS'
    class_id TEXT,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(receiver_id) REFERENCES users(id),
    FOREIGN KEY(class_id) REFERENCES classes(id)
  );

  CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY,
    title TEXT,
    course_id TEXT,
    content TEXT, -- JSON string of questions
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(course_id) REFERENCES courses(id)
  );

  CREATE TABLE IF NOT EXISTS quiz_results (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    quiz_id TEXT,
    score REAL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id),
    FOREIGN KEY(quiz_id) REFERENCES quizzes(id)
  );

  CREATE TABLE IF NOT EXISTS enrollments (
    student_id TEXT,
    course_id TEXT,
    PRIMARY KEY(student_id, course_id),
    FOREIGN KEY(student_id) REFERENCES users(id),
    FOREIGN KEY(course_id) REFERENCES courses(id)
  );

  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    title TEXT,
    description TEXT,
    start_time DATETIME,
    end_time DATETIME,
    user_id TEXT,
    class_id TEXT,
    faculty_id TEXT,
    type TEXT, -- 'ACADEMIC', 'EXAM', 'HOLIDAY', 'OTHER', 'MEETING'
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(class_id) REFERENCES classes(id),
    FOREIGN KEY(faculty_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    faculty_id TEXT,
    course_id TEXT,
    is_active INTEGER DEFAULT 1,
    start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(faculty_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS nba_data (
    id TEXT PRIMARY KEY,
    category TEXT,
    metric_name TEXT,
    value REAL,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS lab_submissions (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    language TEXT,
    code TEXT,
    grade REAL,
    feedback TEXT,
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS study_material (
    id TEXT PRIMARY KEY,
    faculty_id TEXT,
    title TEXT,
    content TEXT,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(faculty_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS assessments (
    id TEXT PRIMARY KEY,
    faculty_id TEXT,
    course_id TEXT,
    title TEXT,
    due_date DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(faculty_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS grades (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    course_id TEXT,
    grade REAL,
    credits INTEGER DEFAULT 3,
    remarks TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id),
    FOREIGN KEY(course_id) REFERENCES courses(id)
  );

  CREATE TABLE IF NOT EXISTS credits (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    activity_name TEXT,
    points INTEGER,
    type TEXT, -- 'QUIZ', 'PROJECT', 'ATTENDANCE', 'OTHER'
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT,
    message TEXT,
    type TEXT, -- 'INFO', 'ALERT', 'SUCCESS'
    is_read INTEGER DEFAULT 0,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    title TEXT,
    description TEXT,
    status TEXT, -- 'IN_PROGRESS', 'COMPLETED', 'UNDER_REVIEW'
    tech_stack TEXT,
    link TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS practice_questions (
    id TEXT PRIMARY KEY,
    category TEXT, -- 'APTITUDE', 'TECHNICAL'
    department_id TEXT, -- NULL for Aptitude
    question TEXT,
    options TEXT, -- JSON string
    correct_answer TEXT,
    explanation TEXT,
    difficulty TEXT, -- 'EASY', 'MEDIUM', 'HARD'
    FOREIGN KEY(department_id) REFERENCES departments(id)
  );

  CREATE TABLE IF NOT EXISTS study_rooms (
    id TEXT PRIMARY KEY,
    name TEXT,
    subject TEXT,
    active_students_count INTEGER DEFAULT 0,
    stream_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tutoring_offers (
    id TEXT PRIMARY KEY,
    tutor_id TEXT,
    subject TEXT,
    points_required INTEGER,
    description TEXT,
    status TEXT DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'BOOKED', 'COMPLETED'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(tutor_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS badges (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    name TEXT,
    description TEXT,
    issuer TEXT,
    blockchain_hash TEXT,
    issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS study_quest_progress (
    student_id TEXT,
    chapter_id TEXT,
    status TEXT DEFAULT 'LOCKED', -- 'LOCKED', 'UNLOCKED', 'COMPLETED'
    PRIMARY KEY(student_id, chapter_id),
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    student_id TEXT,
    title TEXT,
    text_content TEXT,
    summary TEXT,
    quiz_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS textbooks (
    id TEXT PRIMARY KEY,
    owner_id TEXT,
    title TEXT,
    isbn TEXT,
    condition TEXT,
    price_points INTEGER,
    status TEXT DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'MATCHED', 'SOLD'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(owner_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS lecture_content (
    id TEXT PRIMARY KEY,
    faculty_id TEXT,
    title TEXT,
    content_type TEXT, -- 'PDF', 'AUDIO'
    summary TEXT,
    quiz_json TEXT,
    flashcards_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(faculty_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    title TEXT,
    steps_json TEXT,
    is_completed INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS class_feedback (
    id TEXT PRIMARY KEY,
    course_id TEXT,
    student_id TEXT,
    emoji TEXT,
    comment TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(course_id) REFERENCES courses(id),
    FOREIGN KEY(student_id) REFERENCES users(id)
  );
`);

// Seed initial data
const firstNames = ['Alex', 'Maria', 'James', 'Lisa', 'Sam', 'Elena', 'David', 'Sarah', 'Michael', 'Emily', 'Robert', 'Jessica', 'William', 'Olivia', 'Daniel', 'Sophia', 'Matthew', 'Isabella', 'Joseph', 'Mia', 'Anthony', 'Charlotte', 'Christopher', 'Amelia', 'Andrew', 'Evelyn', 'Joshua', 'Abigail', 'Ryan', 'Harper'];
const lastNames = ['Rivera', 'Garcia', 'Wilson', 'Taylor', 'Chen', 'Rodriguez', 'Kim', 'Smith', 'Brown', 'White', 'Black', 'Davis', 'Miller', 'Jones', 'Moore', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill'];

const insertDept = db.prepare('INSERT OR IGNORE INTO departments (id, name) VALUES (?, ?)');
const insertClass = db.prepare('INSERT OR IGNORE INTO classes (id, name, department_id) VALUES (?, ?, ?)');
const insertUser = db.prepare('INSERT OR IGNORE INTO users (id, username, password, name, email, role, points, streak, class_id, department_id, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
const insertCourse = db.prepare('INSERT OR IGNORE INTO courses (id, name, code, faculty_id, class_id) VALUES (?, ?, ?, ?, ?)');
const insertEnrollment = db.prepare('INSERT OR IGNORE INTO enrollments (student_id, course_id) VALUES (?, ?)');
const insertGrade = db.prepare('INSERT OR IGNORE INTO grades (id, student_id, course_id, grade, remarks) VALUES (?, ?, ?, ?, ?)');

// Departments
const depts = [
  { id: 'dept-cse', name: 'Computer Science & Engineering' },
  { id: 'dept-it', name: 'Information Technology' },
  { id: 'dept-aids', name: 'AI & Data Science' },
  { id: 'dept-mech', name: 'Mechanical Engineering' },
  { id: 'dept-civil', name: 'Civil Engineering' },
  { id: 'dept-agri', name: 'Agricultural Engineering' },
  { id: 'dept-ece', name: 'Electronics & Communication' },
  { id: 'dept-ee', name: 'Electrical Engineering' },
  { id: 'dept-mechatronics', name: 'Mechatronics' },
  { id: 'dept-cyber', name: 'Cyber Security' }
];
depts.forEach(d => insertDept.run(d.id, d.name));

// Seed NBA Data and Practice Questions after departments are seeded
db.exec(`
  INSERT OR IGNORE INTO nba_data (id, category, metric_name, value) VALUES 
  ('NBA-1', 'ACADEMIC', 'Student Teacher Ratio', 15.2),
  ('NBA-2', 'SUCCESS', 'Graduation Rate', 94.5),
  ('NBA-3', 'RESEARCH', 'Publications', 120),
  ('NBA-4', 'QUALITY', 'Admission Quality Index', 8.8);

  -- Seed Practice Questions
  INSERT OR IGNORE INTO practice_questions (id, category, question, options, correct_answer, explanation, difficulty) VALUES
  ('apt-1', 'APTITUDE', 'A train 120m long passes a pole in 12 seconds. What is its speed?', '["36 km/h", "45 km/h", "30 km/h", "40 km/h"]', '36 km/h', 'Speed = Distance / Time = 120/12 = 10 m/s. To km/h: 10 * 18/5 = 36 km/h.', 'EASY'),
  ('apt-2', 'APTITUDE', 'If 20% of a number is 12, what is 50% of that number?', '["24", "30", "36", "40"]', '30', '20% = 12 => 100% = 60. 50% of 60 = 30.', 'EASY'),
  ('mock-1', 'MOCK_TEST', 'Which of the following is a key feature of Agile methodology?', '["Sequential development", "Iterative development", "Fixed requirements", "No customer involvement"]', 'Iterative development', 'Agile focuses on iterative development and customer feedback.', 'MEDIUM'),
  ('mock-2', 'MOCK_TEST', 'What does SDLC stand for?', '["Software Development Life Cycle", "System Design Logic Cycle", "Software Design Level Code", "System Development Level Cycle"]', 'Software Development Life Cycle', 'SDLC is the process used by the software industry to design, develop and test high quality softwares.', 'EASY'),
  ('mock-3', 'MOCK_TEST', 'What is the purpose of a "Sprint" in Scrum?', '["A long-term goal", "A fixed time period for work", "A meeting for stakeholders", "A documentation phase"]', 'A fixed time period for work', 'A sprint is a short, time-boxed period when a scrum team works to complete a set amount of work.', 'MEDIUM');

  INSERT OR IGNORE INTO practice_questions (id, category, department_id, question, options, correct_answer, explanation, difficulty) VALUES
  ('tech-1', 'TECHNICAL', 'dept-cse', 'What is the time complexity of searching in a balanced Binary Search Tree?', '["O(n)", "O(log n)", "O(n log n)", "O(1)"]', 'O(log n)', 'In a balanced BST, each comparison halves the search space.', 'MEDIUM'),
  ('tech-2', 'TECHNICAL', 'dept-cse', 'Which data structure uses LIFO principle?', '["Queue", "Stack", "Linked List", "Array"]', 'Stack', 'Stack follows Last-In-First-Out (LIFO) principle.', 'EASY'),
  ('tech-3', 'TECHNICAL', 'dept-it', 'What does HTTP stand for?', '["HyperText Transfer Protocol", "HyperText Transmission Process", "High Transfer Text Protocol", "Hyperlink Text Transfer Process"]', 'HyperText Transfer Protocol', 'HTTP is the foundation of data communication for the World Wide Web.', 'EASY'),
  ('tech-4', 'TECHNICAL', 'dept-aids', 'What is the main goal of Supervised Learning?', '["Clustering data", "Predicting output for new input", "Finding hidden patterns", "Reducing dimensionality"]', 'Predicting output for new input', 'Supervised learning uses labeled data to train models to predict outcomes.', 'MEDIUM');
`);

// Classes
depts.forEach(d => {
  insertClass.run(`class-${d.id.split('-')[1]}-1`, `${d.id.split('-')[1].toUpperCase()}-1`, d.id);
  insertClass.run(`class-${d.id.split('-')[1]}-2`, `${d.id.split('-')[1].toUpperCase()}-2`, d.id);
});

// Faculty & HODs
depts.forEach((d, idx) => {
  const deptCode = d.id.split('-')[1];
  insertUser.run(`hod-${deptCode}`, `hod_${deptCode}`, 'password', `HOD ${deptCode.toUpperCase()}`, `hod_${deptCode}@gsrmvec.com`, 'HOD', 0, 0, null, d.id, '9876543210');
  insertUser.run(`fac-${deptCode}-1`, `faculty_${deptCode}_1`, 'password', `Prof. ${deptCode.toUpperCase()} One`, `fac_${deptCode}_1@gsrmvec.com`, 'FACULTY', 0, 0, null, d.id, '9876543211');
});

// Principal
insertUser.run('prin-1', 'principal1', 'password', 'Principal Smith', 'principal@gsrmvec.com', 'PRINCIPAL', 0, 0, null, null, '9999999999');

// NBA Data Seed
db.exec(`
  DELETE FROM nba_data;
  INSERT INTO nba_data (id, category, metric_name, value) VALUES 
  ('NBA-1', 'ACADEMIC', 'Student Teacher Ratio', 15.2),
  ('NBA-2', 'SUCCESS', 'Graduation Rate', 94.5),
  ('NBA-3', 'RESEARCH', 'Publications', 450),
  ('NBA-4', 'QUALITY', 'Admission Quality Index', 8.8),
  ('NBA-5', 'PLACEMENT', 'Placement Rate', 88.4);
`);

// Publications Seed
const insertPub = db.prepare('INSERT OR IGNORE INTO publications (id, title, authors, journal, year, link, department_id) VALUES (?, ?, ?, ?, ?, ?, ?)');
depts.forEach(d => {
  for(let i=1; i<=3; i++) {
    insertPub.run(uuidv4(), `${d.name} Research Paper ${i}`, 'Author A, Author B', 'IEEE Journal', 2023 + i, 'https://ieee.org', d.id);
  }
});

// Courses
depts.forEach(d => {
  const deptCode = d.id.split('-')[1];
  insertCourse.run(`course-${deptCode}-1`, `${deptCode.toUpperCase()} Core`, `${deptCode.toUpperCase()}101`, `fac-${deptCode}-1`, `class-${deptCode}-1`);
  insertCourse.run(`course-${deptCode}-2`, `${deptCode.toUpperCase()} Advanced`, `${deptCode.toUpperCase()}201`, `fac-${deptCode}-1`, `class-${deptCode}-2`);
});

// Students Seed & Enrollments
for (let i = 1; i <= 100; i++) {
  const deptIdx = i % depts.length;
  const d = depts[deptIdx];
  const deptCode = d.id.split('-')[1];
  const studentId = `stu-${i}`;
  const username = `student${i}`;
  const firstName = firstNames[i % firstNames.length];
  const lastName = lastNames[i % lastNames.length];
  const name = `${firstName} ${lastName}`;
  const email = `${firstName.toLowerCase()}${deptCode}${i}@gsrmvec.com`;
  const classId = `class-${deptCode}-${(i % 2) + 1}`;
  
  insertUser.run(studentId, username, 'password', name, email, 'STUDENT', Math.floor(Math.random()*1000), Math.floor(Math.random()*20), classId, d.id, '9000000000');
  
  const classCourses = db.prepare('SELECT id FROM courses WHERE class_id = ?').all(classId) as any[];
  classCourses.forEach(c => {
    insertEnrollment.run(studentId, c.id);
    insertGrade.run(uuidv4(), studentId, c.id, Math.floor(Math.random() * 40) + 60, 'Good progress');
  });
}

// Events
const insertEvent = db.prepare('INSERT OR IGNORE INTO events (id, title, description, start_time, end_time, user_id, type) VALUES (?, ?, ?, ?, ?, ?, ?)');
const today = new Date();
for (let i = -7; i <= 7; i++) {
  const date = new Date(today);
  date.setDate(today.getDate() + i);
  const dateStr = date.toISOString().split('T')[0];
  
  insertEvent.run(uuidv4(), `Lecture: CS101`, 'Intro to CS regular session', `${dateStr}T10:00:00`, `${dateStr}T11:30:00`, 'fac-cse-1', 'ACADEMIC');
  insertEvent.run(uuidv4(), `Lab: EE201`, 'Digital Electronics Lab', `${dateStr}T14:00:00`, `${dateStr}T16:00:00`, 'fac-ee-1', 'ACADEMIC');
}

// Seed Quizzes
const quizCount = db.prepare('SELECT COUNT(*) as count FROM quizzes').get() as any;
if (quizCount.count === 0) {
  const courses = db.prepare('SELECT id FROM courses').all() as any[];
  courses.forEach(course => {
    db.prepare('INSERT INTO quizzes (id, course_id, title, content) VALUES (?, ?, ?, ?)').run(
      uuidv4(),
      course.id,
      `${course.id} - Weekly Knowledge Check`,
      JSON.stringify([
        { question: "What is the primary goal of this subject?", options: ["Option A", "Option B", "Option C"], answer: 0 },
        { question: "Which concept is most important?", options: ["Concept X", "Concept Y", "Concept Z"], answer: 1 }
      ])
    );
  });
}

async function startServer() {
  console.log('Starting server initialization...');
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  console.log('Setting up middleware...');
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    console.log('Health check requested');
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Track connected clients
  const clients = new Map<string, { ws: WebSocket, role: string, classId?: string, name: string }>();
  const messageHistory: any[] = [];

  wss.on('connection', (ws) => {
    let clientId: string;

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === 'IDENTIFY' || data.type === 'JOIN') {
          clientId = data.userId;
          clients.set(clientId, { ws, role: data.role, classId: data.classId, name: data.name || 'User' });
          // Send history for global chat
          ws.send(JSON.stringify({ type: 'HISTORY', messages: messageHistory.slice(-50) }));
        }

        if (data.type === 'CHAT_MESSAGE' || data.type === 'SEND_MESSAGE') {
          const msgData = data.data || data;
          const { senderId, senderName, content, messageType, classId, receiverId } = msgData;
          const type = messageType || 'GLOBAL';
          const id = uuidv4();
          
          db.prepare('INSERT INTO messages (id, sender_id, receiver_id, content, type, class_id) VALUES (?, ?, ?, ?, ?, ?)')
            .run(id, senderId, receiverId || null, content, type, classId || null);
          
          const newMessage = { 
            id, 
            senderId, 
            senderName: senderName || 'Unknown', 
            content, 
            type: type || 'GLOBAL', 
            classId, 
            receiverId, 
            timestamp: new Date().toISOString() 
          };

          if (type === 'GLOBAL' || !type) {
            messageHistory.push(newMessage);
          }

          const msgEvent = JSON.stringify({
            type: 'MESSAGE_RECEIVED',
            message: newMessage,
            data: newMessage // for compatibility
          });

          // Broadcast based on type
          clients.forEach((client, id) => {
            if (client.ws.readyState === WebSocket.OPEN) {
              if (type === 'GLOBAL' || !type) {
                client.ws.send(msgEvent);
              } else if (type === 'CLASS' && client.classId === classId) {
                client.ws.send(msgEvent);
              } else if (type === 'PRIVATE' && (id === receiverId || id === senderId)) {
                client.ws.send(msgEvent);
              }
            }
          });
        }

        if (data.type === 'DOUBT') {
          const event = JSON.stringify({
            type: 'NEW_DOUBT',
            data: data.data
          });
          clients.forEach(client => {
            if (client.role === 'FACULTY' && client.ws.readyState === WebSocket.OPEN) {
              client.ws.send(event);
            }
          });
        }
      } catch (e) {
        console.error('WS message error:', e);
      }
    });

    ws.on('close', () => {
      if (clientId) clients.delete(clientId);
    });
  });

  // AI Tutor Endpoint
  app.post('/api/ai/tutor', async (req, res) => {
    const { query, userId } = req.body;
    try {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
      const courseInfo = db.prepare(`
        SELECT c.name, c.id 
        FROM courses c 
        JOIN enrollments e ON c.id = e.course_id 
        WHERE e.student_id = ?
      `).all(userId) as any[];

      const context = `You are Sentinel AI, a specialized academic tutor for a student named ${user?.name || 'Student'}. 
      The student is enrolled in: ${courseInfo.map(c => `${c.name} (${c.id})`).join(', ')}.
      Provide helpful, concise, and accurate academic guidance. If the question is unrelated to academics, politely redirect them.`;

      const ai = getAI();
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: query,
        config: {
          systemInstruction: context
        }
      });
      res.json({ response: response.text });
    } catch (err) {
      console.error('AI Tutor Error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Student Quizzes
  app.get('/api/student/quizzes', (req, res) => {
    const userId = req.headers['x-user-id'];
    try {
      const quizzes = db.prepare(`
        SELECT q.*, c.name as course_name 
        FROM quizzes q
        JOIN courses c ON q.course_id = c.id
        JOIN enrollments e ON c.id = e.course_id
        WHERE e.student_id = ?
      `).all(userId);
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin Email (Mock)
  app.post('/api/admin/email', (req, res) => {
    const { to, subject, body } = req.body;
    console.log(`[REAL-TIME EMAIL SENT] To: ${to}, Subject: ${subject}, Body: ${body}`);
    res.json({ success: true, message: 'Email sent successfully' });
  });

  app.get('/api/student/history/:studentId', (req, res) => {
    try {
      const attendance = db.prepare('SELECT "ATTENDANCE" as type, timestamp, status as detail FROM attendance WHERE student_id = ?').all(req.params.studentId);
      const credits = db.prepare('SELECT "CREDIT" as type, timestamp, activity_name || " (+" || points || " pts)" as detail FROM credits WHERE student_id = ?').all(req.params.studentId);
      const submissions = db.prepare('SELECT "LAB" as type, submitted_at as timestamp, "Grade: " || grade as detail FROM lab_submissions WHERE student_id = ?').all(req.params.studentId);
      
      const history = [...attendance, ...credits, ...submissions].sort((a: any, b: any) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      
      res.json(history);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/student/credits/:studentId', (req, res) => {
    try {
      const credits = db.prepare('SELECT * FROM credits WHERE student_id = ? ORDER BY timestamp DESC').all(req.params.studentId);
      res.json(credits);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/notifications/:userId', (req, res) => {
    try {
      const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20').all(req.params.userId);
      res.json(notifications);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/notifications/read/:id', (req, res) => {
    try {
      db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/student/projects/:studentId', (req, res) => {
    try {
      const projects = db.prepare('SELECT * FROM projects WHERE student_id = ? ORDER BY created_at DESC').all(req.params.studentId);
      res.json(projects);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/student/projects', (req, res) => {
    const { studentId, title, description, techStack, link, status } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO projects (id, student_id, title, description, tech_stack, link, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, studentId, title, description, techStack, link, status || 'IN_PROGRESS');
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/student/projects/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/practice/questions', (req, res) => {
    const { category, departmentId } = req.query;
    try {
      let query = 'SELECT * FROM practice_questions';
      const params: any[] = [];
      if (category) {
        query += ' WHERE category = ?';
        params.push(category);
        if (departmentId && category === 'TECHNICAL') {
          query += ' AND (department_id = ? OR department_id IS NULL)';
          params.push(departmentId);
        }
      }
      const questions = db.prepare(query).all(...params);
      res.json(questions);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/practice/submit', (req, res) => {
    const { studentId, score, category, activityName } = req.body;
    try {
      const creditId = uuidv4();
      const points = Math.floor(score / 10); // 10 points per 100% score
      if (points > 0) {
        db.prepare('INSERT INTO credits (id, student_id, activity_name, points, type) VALUES (?, ?, ?, ?, ?)')
          .run(creditId, studentId, activityName || `${category} Quiz`, points, 'QUIZ');
        db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(points * 10, studentId);
      }
      res.json({ success: true, pointsEarned: points });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/events/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/student/grades/:studentId', (req, res) => {
    try {
      const grades = db.prepare(`
        SELECT g.*, c.name as course_name, c.code as course_code
        FROM grades g
        JOIN courses c ON g.course_id = c.id
        WHERE g.student_id = ?
      `).all(req.params.studentId);
      res.json(grades);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/users/create', (req, res) => {
    const { username, password, name, email, role, class_id, department_id, phone, id } = req.body;
    try {
      const userId = id || uuidv4();
      insertUser.run(userId, username, password || 'password', name, email, role, 0, 0, class_id || null, department_id || null, phone || null);
      res.json({ success: true, userId });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/admin/export/students', (req, res) => {
    try {
      const students = db.prepare(`
        SELECT u.id, u.name, u.email, u.role, c.name as class_name, d.name as department_name
        FROM users u
        LEFT JOIN classes c ON u.class_id = c.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.role = 'STUDENT'
      `).all();
      const csv = Papa.unparse(students);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=students.csv');
      res.send(csv);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/admin/export/faculty', (req, res) => {
    try {
      const faculty = db.prepare(`
        SELECT u.id, u.name, u.email, u.role, d.name as department_name
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.role IN ('FACULTY', 'HOD')
      `).all();
      const csv = Papa.unparse(faculty);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=faculty.csv');
      res.send(csv);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/admin/import/users', (req, res) => {
    const { users } = req.body;
    try {
      const stmt = db.prepare('INSERT OR REPLACE INTO users (id, username, password, name, email, role, points, streak, class_id, department_id, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const transaction = db.transaction((usersList) => {
        for (const u of usersList) {
          stmt.run(u.id || uuidv4(), u.username, u.password || 'password', u.name, u.email, u.role, u.points || 0, u.streak || 0, u.class_id || null, u.department_id || null, u.phone || null);
        }
      });
      transaction(users);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // API Routes
  app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare(`
      SELECT u.*, c.name as class_name, d.name as department_name 
      FROM users u 
      LEFT JOIN classes c ON u.class_id = c.id 
      LEFT JOIN departments d ON u.department_id = d.id 
      WHERE u.username = ? AND u.password = ?
    `).get(username, password) as any;
    
    if (user) {
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  app.get('/api/attendance/:studentId', (req, res) => {
    const records = db.prepare('SELECT * FROM attendance WHERE student_id = ? ORDER BY timestamp DESC LIMIT 10').all(req.params.studentId);
    res.json(records);
  });

  app.post('/api/attendance/scan', (req, res) => {
    const { studentId, courseId, lat, lng, token } = req.body;
    console.log(`[Scan Attempt] Student: ${studentId}, Token: ${token?.slice(0, 10)}...`);
    
    try {
      if (!token) {
        console.log('[Scan Failed] Token missing');
        return res.status(400).json({ error: 'Token missing' });
      }

      // Decode and validate token
      let decoded;
      try {
        decoded = Buffer.from(token, 'base64').toString('utf-8');
        console.log(`[Scan Debug] Decoded: ${decoded}`);
      } catch (e) {
        console.log('[Scan Failed] Invalid base64');
        return res.status(400).json({ error: 'Invalid token format' });
      }

      const parts = decoded.split('|');
      const tCourseId = parts[0];
      const tTimestamp = parts.length === 4 ? parts[2] : parts[1];
      
      if (!tCourseId || !tTimestamp) {
        console.log('[Scan Failed] Invalid structure');
        return res.status(400).json({ error: 'Invalid token structure' });
      }

      const currentTimestamp = Math.floor(Date.now() / 10000);
      const tokenTimestamp = parseInt(tTimestamp);
      
      console.log(`[Scan Debug] Current: ${currentTimestamp}, Token: ${tokenTimestamp}, Diff: ${Math.abs(currentTimestamp - tokenTimestamp)}`);

      // Allow 120 seconds window (current + 11 previous windows) to be very generous
      if (isNaN(tokenTimestamp) || Math.abs(currentTimestamp - tokenTimestamp) > 12) {
        console.log('[Scan Failed] Token expired');
        return res.status(400).json({ error: 'Token expired' });
      }

      const id = uuidv4();
      db.prepare('INSERT INTO attendance (id, student_id, course_id, location_lat, location_lng) VALUES (?, ?, ?, ?, ?)')
        .run(id, studentId, tCourseId || courseId, lat || null, lng || null);
      
      // Update student points and streak
      db.prepare('UPDATE users SET points = points + 50, streak = streak + 1 WHERE id = ?').run(studentId);
      
      const student = db.prepare('SELECT * FROM users WHERE id = ?').get(studentId) as any;
      
      if (!student) {
        console.log('[Scan Failed] Student not found');
        return res.status(404).json({ error: 'Student not found' });
      }

      console.log(`[Scan Success] Student: ${student.name} marked for ${tCourseId}`);

      // Broadcast to faculty
      const event = JSON.stringify({
        type: 'ATTENDANCE_MARKED',
        data: {
          name: student.name,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: 'ON_TIME',
          studentId: student.id
        }
      });

      clients.forEach(client => {
        if (client.ws.readyState === WebSocket.OPEN && client.role === 'FACULTY') {
          client.ws.send(event);
        }
      });

      res.json({ success: true, user: student, courseId: tCourseId });
    } catch (err) {
      console.error('[Scan Error]', err);
      res.status(500).json({ 
        error: 'Internal server error during validation', 
        details: err.message,
        hint: 'If you are seeing a foreign key error, please log out and log back in to refresh your session.'
      });
    }
  });

  app.get('/api/admin/nba', (req, res) => {
    try {
      const data = db.prepare('SELECT * FROM nba_data').all();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/admin/publications', (req, res) => {
    try {
      const data = db.prepare(`
        SELECT p.*, d.name as department_name 
        FROM publications p 
        JOIN departments d ON p.department_id = d.id
      `).all();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/lab/submit', (req, res) => {
    const { studentId, language, code } = req.body;
    const id = uuidv4();
    try {
      // AI Grading logic would go here in a real app
      // For now, we mock the grade and feedback
      const mockGrade = Math.floor(Math.random() * 40) + 60; // 60-100
      const mockFeedback = "Excellent implementation of logic. Consider optimizing the loop structure for better performance.";
      
      db.prepare('INSERT INTO lab_submissions (id, student_id, language, code, grade, feedback) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, studentId, language, code, mockGrade, mockFeedback);
      
      res.json({ success: true, grade: mockGrade, feedback: mockFeedback });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/lab/history/:studentId', (req, res) => {
    try {
      const history = db.prepare('SELECT * FROM lab_submissions WHERE student_id = ? ORDER BY submitted_at DESC').all(req.params.studentId);
      res.json(history);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/admin/users/:role', (req, res) => {
    const { role } = req.params;
    try {
      const users = db.prepare(`
        SELECT u.id, u.username, u.name, u.role, u.points, u.streak, u.email, u.phone, u.department_id, u.class_id,
               d.name as department_name, c.name as class_name
        FROM users u
        LEFT JOIN departments d ON u.department_id = d.id
        LEFT JOIN classes c ON u.class_id = c.id
        WHERE u.role = ?
      `).all(role);
      res.json(users);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/users', (req, res) => {
    const { username, password, name, role, classId, departmentId } = req.body;
    const id = role === 'STUDENT' ? `stu-${Date.now()}` : (role === 'FACULTY' ? `fac-${Date.now()}` : `staff-${Date.now()}`);
    try {
      db.prepare('INSERT INTO users (id, username, password, name, role, class_id, department_id) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, username, password, name, role, classId || null, departmentId || null);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.patch('/api/admin/users/:userId', (req, res) => {
    const { name, username, password, classId, departmentId } = req.body;
    try {
      db.prepare('UPDATE users SET name = COALESCE(?, name), username = COALESCE(?, username), password = COALESCE(?, password), class_id = COALESCE(?, class_id), department_id = COALESCE(?, department_id) WHERE id = ?')
        .run(name, username, password, classId, departmentId, req.params.userId);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/users/bulk', (req, res) => {
    const { csvData } = req.body;
    try {
      const results = Papa.parse(csvData, { header: true });
      const users = results.data;
      const stmt = db.prepare('INSERT OR IGNORE INTO users (id, username, password, name, role, class_id, department_id) VALUES (?, ?, ?, ?, ?, ?, ?)');
      
      const transaction = db.transaction((users) => {
        for (const user of users) {
          if (!user.username) continue;
          const id = user.role === 'STUDENT' ? `stu-${uuidv4().slice(0, 8)}` : `fac-${uuidv4().slice(0, 8)}`;
          stmt.run(id, user.username, user.password || 'password', user.name, user.role, user.classId || null, user.departmentId || null);
        }
      });
      
      transaction(users);
      res.json({ success: true, count: users.length });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/departments', (req, res) => {
    try {
      const depts = db.prepare('SELECT * FROM departments').all();
      res.json(depts);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/classes', (req, res) => {
    try {
      const classes = db.prepare('SELECT * FROM classes').all();
      res.json(classes);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/admin/analytics/attendance', (req, res) => {
    try {
      const stats = db.prepare(`
        SELECT c.name as className, 
               COUNT(a.id) as attendanceCount,
               (SELECT COUNT(*) FROM enrollments e2 JOIN courses co2 ON e2.course_id = co2.id WHERE co2.class_id = c.id) as totalEnrolled
        FROM classes c
        LEFT JOIN courses co ON c.id = co.class_id
        LEFT JOIN attendance a ON co.id = a.course_id
        GROUP BY c.id
      `).all();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/messages', (req, res) => {
    const { userId, classId, type } = req.query;
    try {
      let messages;
      if (type === 'GLOBAL') {
        messages = db.prepare('SELECT m.*, u.name as sender_name FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.type = "GLOBAL" ORDER BY timestamp ASC').all();
      } else if (type === 'CLASS') {
        messages = db.prepare('SELECT m.*, u.name as sender_name FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.type = "CLASS" AND m.class_id = ? ORDER BY timestamp ASC').all(classId);
      } else {
        messages = db.prepare('SELECT m.*, u.name as sender_name FROM messages m JOIN users u ON m.sender_id = u.id WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?) ORDER BY timestamp ASC').all(userId, req.query.otherId, req.query.otherId, userId);
      }
      res.json(messages);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/courses/:courseId/students', (req, res) => {
    try {
      const { courseId } = req.params;
      const students = db.prepare(`
        SELECT u.* FROM users u
        JOIN courses c ON u.class_id = c.class_id
        WHERE c.id = ? AND u.role = 'STUDENT'
      `).all(courseId);
      res.json(students);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/courses', (req, res) => {
    try {
      const courses = db.prepare('SELECT * FROM courses').all();
      res.json(courses);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/events', (req, res) => {
    const { month, year, userId, classId } = req.query;
    try {
      let query = 'SELECT * FROM events WHERE 1=1';
      const params: any[] = [];
      if (month && year) {
        query += ' AND strftime("%m", start_time) = ? AND strftime("%Y", start_time) = ?';
        params.push(month.toString().padStart(2, '0'), year.toString());
      }
      if (userId || classId) {
        query += ' AND (user_id = ? OR class_id = ? OR user_id IS NULL)';
        params.push(userId, classId);
      }
      const events = db.prepare(query).all(...params);
      res.json(events);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/events', (req, res) => {
    const { title, description, startTime, endTime, userId, type, classId } = req.body;
    console.log('[API] Creating event:', { title, startTime, userId, type });
    const id = uuidv4();
    try {
      const stmt = db.prepare('INSERT INTO events (id, title, description, start_time, end_time, user_id, type, class_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      const result = stmt.run(id, title, description, startTime, endTime, userId, type, classId || null);
      console.log('[API] Event created successfully:', id);
      res.json({ success: true, id });
    } catch (err) {
      console.error('[API] Failed to create event:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Collaborative Study Rooms
  app.get('/api/study-rooms', (req, res) => {
    try {
      const rooms = db.prepare('SELECT * FROM study_rooms ORDER BY created_at DESC').all();
      res.json(rooms);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/study-rooms', (req, res) => {
    const { name, subject, streamUrl } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO study_rooms (id, name, subject, stream_url) VALUES (?, ?, ?, ?)')
        .run(id, name, subject, streamUrl || null);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Tutoring Marketplace
  app.get('/api/tutoring/offers', (req, res) => {
    try {
      const offers = db.prepare(`
        SELECT t.*, u.name as tutor_name 
        FROM tutoring_offers t
        JOIN users u ON t.tutor_id = u.id
        WHERE t.status = 'AVAILABLE'
        ORDER BY t.created_at DESC
      `).all();
      res.json(offers);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/tutoring/offers', (req, res) => {
    const { tutorId, subject, pointsRequired, description } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO tutoring_offers (id, tutor_id, subject, points_required, description) VALUES (?, ?, ?, ?, ?)')
        .run(id, tutorId, subject, pointsRequired, description);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Digital Skill Badges
  app.get('/api/badges/:studentId', (req, res) => {
    try {
      const badges = db.prepare('SELECT * FROM badges WHERE student_id = ? ORDER BY issued_at DESC').all(req.params.studentId);
      res.json(badges);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/badges', (req, res) => {
    const { studentId, name, description, issuer } = req.body;
    const id = uuidv4();
    const blockchainHash = uuidv4().replace(/-/g, ''); // Mock blockchain hash
    try {
      db.prepare('INSERT INTO badges (id, student_id, name, description, issuer, blockchain_hash) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, studentId, name, description, issuer, blockchainHash);
      res.json({ success: true, id, blockchainHash });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Study Quest
  app.get('/api/study-quest/:studentId', (req, res) => {
    try {
      const progress = db.prepare('SELECT * FROM study_quest_progress WHERE student_id = ?').all(req.params.studentId);
      res.json(progress);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/study-quest/unlock', (req, res) => {
    const { studentId, chapterId } = req.body;
    try {
      // Mark current as COMPLETED
      db.prepare('INSERT OR REPLACE INTO study_quest_progress (student_id, chapter_id, status) VALUES (?, ?, ?)')
        .run(studentId, chapterId, 'COMPLETED');
      
      // Unlock next chapter
      const chapters = ['ch1', 'ch2', 'ch3', 'ch4'];
      const currentIndex = chapters.indexOf(chapterId);
      if (currentIndex !== -1 && currentIndex < chapters.length - 1) {
        const nextId = chapters[currentIndex + 1];
        db.prepare('INSERT OR IGNORE INTO study_quest_progress (student_id, chapter_id, status) VALUES (?, ?, ?)')
          .run(studentId, nextId, 'UNLOCKED');
      }
      
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/user/award', (req, res) => {
    const { userId, points, xp } = req.body;
    try {
      db.prepare('UPDATE users SET points = points + ?, streak = streak + ? WHERE id = ?')
        .run(points || 0, xp || 0, userId);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // AI Study Buddy (Notes Synthesis)
  app.post('/api/notes/synthesize', async (req, res) => {
    const { studentId, title, textContent } = req.body;
    const id = uuidv4();
    try {
      const ai = getAI();
      const prompt = `Synthesize these notes: "${textContent}". 
      Provide a summary and a 5-question mock quiz in JSON format.
      Format: { "summary": "...", "quiz": [ { "question": "...", "options": ["...", "..."], "answer": 0 }, ... ] }`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });
      
      const result = JSON.parse(response.text);
      
      db.prepare('INSERT INTO notes (id, student_id, title, text_content, summary, quiz_json) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, studentId, title, textContent, result.summary, JSON.stringify(result.quiz));
      
      res.json({ success: true, id, ...result });
    } catch (err) {
      console.error('Notes Synthesis Error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // BookSwap Marketplace
  app.get('/api/textbooks', (req, res) => {
    try {
      const books = db.prepare(`
        SELECT t.*, u.name as owner_name 
        FROM textbooks t
        JOIN users u ON t.owner_id = u.id
        WHERE t.status = 'AVAILABLE'
        ORDER BY t.created_at DESC
      `).all();
      res.json(books);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/textbooks', (req, res) => {
    const { ownerId, title, isbn, condition, pricePoints } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO textbooks (id, owner_id, title, isbn, condition, price_points) VALUES (?, ?, ?, ?, ?, ?)')
        .run(id, ownerId, title, isbn, condition, pricePoints);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Lecture-to-Quiz
  app.post('/api/lectures/generate', async (req, res) => {
    const { facultyId, title, rawContent, contentType } = req.body;
    const id = uuidv4();
    try {
      const ai = getAI();
      const prompt = `Analyze this lecture content: "${rawContent}". 
      Generate a 10-question quiz, 5 flashcards, and a 3-sentence summary.
      Format: { "summary": "...", "quiz": [...], "flashcards": [{ "front": "...", "back": "..." }, ...] }`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });
      
      const result = JSON.parse(response.text);
      
      db.prepare('INSERT INTO lecture_content (id, faculty_id, title, content_type, summary, quiz_json, flashcards_json) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, facultyId, title, contentType, result.summary, JSON.stringify(result.quiz), JSON.stringify(result.flashcards));
      
      res.json({ success: true, id, ...result });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Goblin Task Breaker
  app.post('/api/tasks/break', async (req, res) => {
    const { userId, title } = req.body;
    const id = uuidv4();
    try {
      const ai = getAI();
      const prompt = `Break this task into 10 tiny, manageable steps: "${title}".
      Return ONLY a JSON object with a "steps" array of strings.`;
      
      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["steps"]
          }
        }
      });
      
      const result = JSON.parse(response.text);
      
      db.prepare('INSERT INTO tasks (id, user_id, title, steps_json) VALUES (?, ?, ?, ?)')
        .run(id, userId, title, JSON.stringify(result.steps));
      
      res.json({ success: true, id, steps: result.steps });
    } catch (err) {
      console.error('Task Break Error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Sentiment Analysis Dashboard
  app.post('/api/feedback', (req, res) => {
    const { courseId, studentId, emoji, comment } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO class_feedback (id, course_id, student_id, emoji, comment) VALUES (?, ?, ?, ?, ?)')
        .run(id, courseId, studentId, emoji, comment || null);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/faculty/feedback/:courseId', (req, res) => {
    try {
      const feedback = db.prepare('SELECT * FROM class_feedback WHERE course_id = ? ORDER BY timestamp DESC').all(req.params.courseId);
      res.json(feedback);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/faculty/class-requests', (req, res) => {
    try {
      const requests = db.prepare(`
        SELECT r.*, u.name as faculty_name, d.name as department_name 
        FROM class_requests r
        JOIN users u ON r.faculty_id = u.id
        JOIN departments d ON r.department_id = d.id
      `).all();
      res.json(requests);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/faculty/class-requests', (req, res) => {
    const { facultyId, name, departmentId } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO class_requests (id, faculty_id, name, department_id) VALUES (?, ?, ?, ?)')
        .run(id, facultyId, name, departmentId);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.patch('/api/admin/class-requests/:id', (req, res) => {
    const { status } = req.body;
    try {
      const request = db.prepare('SELECT * FROM class_requests WHERE id = ?').get(req.params.id) as any;
      if (status === 'APPROVED') {
        const classId = `class-${request.department_id.split('-')[1]}-${Date.now()}`;
        db.prepare('INSERT INTO classes (id, name, department_id) VALUES (?, ?, ?)').run(classId, request.name, request.department_id);
      }
      db.prepare('UPDATE class_requests SET status = ? WHERE id = ?').run(status, req.params.id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/admin/nba/publications', (req, res) => {
    try {
      const pubs = db.prepare(`
        SELECT p.*, d.name as department_name 
        FROM publications p
        JOIN departments d ON p.department_id = d.id
      `).all();
      res.json(pubs);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/admin/nba/str', (req, res) => {
    try {
      const classes = db.prepare('SELECT id, name FROM classes').all() as any[];
      const data = classes.map(c => {
        const studentCount = db.prepare('SELECT COUNT(*) as count FROM users WHERE class_id = ?').get(c.id) as any;
        const facultyCount = db.prepare('SELECT COUNT(*) as count FROM courses WHERE class_id = ?').get(c.id) as any; // Simplified: 1 course = 1 faculty active
        return {
          className: c.name,
          ratio: facultyCount.count > 0 ? (studentCount.count / facultyCount.count).toFixed(1) : studentCount.count
        };
      });
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/attendance/manual', (req, res) => {
    const { studentId, courseId, date, status } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO attendance (id, student_id, course_id, timestamp, status) VALUES (?, ?, ?, ?, ?)')
        .run(id, studentId, courseId, date || new Date().toISOString(), status || 'PRESENT');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/attendance/bulk', (req, res) => {
    const { studentIds, courseId, status, date } = req.body;
    try {
      const stmt = db.prepare('INSERT OR REPLACE INTO attendance (id, student_id, course_id, status, timestamp) VALUES (?, ?, ?, ?, ?)');
      const timestamp = date || new Date().toISOString();
      
      const transaction = db.transaction((ids) => {
        for (const studentId of ids) {
          stmt.run(uuidv4(), studentId, courseId, status, timestamp);
        }
      });
      
      transaction(studentIds);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/attendance/feedback', (req, res) => {
    const { studentId, courseId, emoji, comment } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO class_feedback (id, student_id, course_id, emoji, comment) VALUES (?, ?, ?, ?, ?)')
        .run(id, studentId, courseId, emoji, comment);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/schedule', (req, res) => {
    const { userId } = req.query;
    try {
      let events;
      if (userId) {
        events = db.prepare('SELECT * FROM events WHERE user_id = ? OR type = "HOLIDAY"').all(userId);
      } else {
        events = db.prepare('SELECT * FROM events').all();
      }
      res.json(events);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/schedule', (req, res) => {
    const { title, description, startTime, endTime, userId, type } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO events (id, title, description, start_time, end_time, user_id, type) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, title, description, startTime, endTime, userId, type);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/leaderboard', (req, res) => {
    try {
      const leaderboard = db.prepare('SELECT id as userId, name, points, streak FROM users WHERE role = "STUDENT" ORDER BY points DESC LIMIT 10').all();
      const rankedLeaderboard = leaderboard.map((entry: any, index: number) => ({
        ...entry,
        rank: index + 1
      }));
      res.json(rankedLeaderboard);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/faculty/materials', (req, res) => {
    const { facultyId, title, content } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO study_material (id, faculty_id, title, content) VALUES (?, ?, ?, ?)').run(id, facultyId, title, content);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/faculty/materials/:facultyId', (req, res) => {
    try {
      const materials = db.prepare('SELECT * FROM study_material WHERE faculty_id = ? ORDER BY uploaded_at DESC').all(req.params.facultyId);
      res.json(materials);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/faculty/assessments', (req, res) => {
    const { facultyId, courseId, title, dueDate } = req.body;
    const id = uuidv4();
    try {
      db.prepare('INSERT INTO assessments (id, faculty_id, course_id, title, due_date) VALUES (?, ?, ?, ?, ?)').run(id, facultyId, courseId, title, dueDate);
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/student/assessments', (req, res) => {
    try {
      const assessments = db.prepare('SELECT * FROM assessments ORDER BY due_date ASC').all();
      res.json(assessments);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/faculty/stats/:facultyId', (req, res) => {
    // Mock stats for faculty
    res.json({
      totalStudents: 156,
      averageAttendance: 88,
      activeSessions: 1
    });
  });

  // Debug endpoint to view database tables
  app.get('/api/debug/db/:table', (req, res) => {
    const { table } = req.params;
    const allowedTables = ['users', 'attendance', 'sessions'];
    if (!allowedTables.includes(table)) {
      return res.status(400).json({ error: 'Invalid table' });
    }
    try {
      const data = db.prepare(`SELECT * FROM ${table}`).all();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite Integration
  if (process.env.NODE_ENV !== 'production') {
    try {
      console.log('Initializing Vite dev server...');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      console.log('Vite middleware integrated');
    } catch (viteErr) {
      console.error('Vite initialization failed:', viteErr);
    }
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Fatal server error:', err);
});
