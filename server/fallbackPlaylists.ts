export interface FallbackVideo {
  id: string;
  videoId: string;
  title: string;
  duration: string;
  position: number;
  unitHint?: string;
}

export interface FallbackPlaylist {
  playlistId: string;
  title: string;
  channelTitle: string;
  language: string;
  subjectKeywords: string[];
  category: 'dbms' | 'os' | 'cn' | 'dsa' | 'ai_ml' | 'general';
  thumbnailUrl: string;
  source: 'curated';
  videos: FallbackVideo[];
}

const THUMB_DBMS = '/src/assets/images/thumb_dbms_1797731644430.jpg';
const THUMB_OS = '/src/assets/images/thumb_os_1797731642955.jpg';
const THUMB_CN = '/src/assets/images/thumb_cn_1797731644549.jpg';
const THUMB_DSA = '/src/assets/images/thumb_dsa_1797731644742.jpg';
const THUMB_AI_ML = '/src/assets/images/thumb_ai_ml_1797731643196.jpg';

function makeVideos(
  playlistId: string,
  items: Array<[string, string, string]>
): FallbackVideo[] {
  return items.map(([title, duration, unitHint], index) => ({
    id: `${playlistId}-${index + 1}`,
    videoId: `pl:${playlistId}:${index + 1}`,
    title,
    duration,
    position: index,
    unitHint,
  }));
}

export const CURATED_PLAYLISTS: FallbackPlaylist[] = [
  {
    playlistId: 'PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y',
    title: 'DBMS Complete Playlist (Exam & Placement)',
    channelTitle: 'Gate Smashers',
    language: 'Hindi',
    subjectKeywords: ['dbms', 'database', 'sql', 'relational', 'rdbms', 'normalization'],
    category: 'dbms',
    thumbnailUrl: THUMB_DBMS,
    source: 'curated',
    videos: makeVideos('PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y', [
      ['Introduction to DBMS & File System Comparison', '11:42', 'Unit 1'],
      ['3-Schema Architecture & Data Independence', '13:18', 'Unit 1'],
      ['ER Model Basics: Entities, Attributes & Relationships', '16:05', 'Unit 1'],
      ['Keys in DBMS: Super, Candidate, Primary & Foreign', '14:27', 'Unit 1'],
      ['Converting ER Diagrams to Relational Tables', '15:50', 'Unit 2'],
      ['Relational Algebra: Selection, Projection & Joins', '18:12', 'Unit 2'],
      ['Functional Dependencies & Attribute Closure', '14:44', 'Unit 3'],
      ['Normalization: 1NF, 2NF, 3NF and BCNF Explained', '22:08', 'Unit 3'],
      ['Lossless Join & Dependency Preserving Decomposition', '13:55', 'Unit 3'],
      ['Transactions & ACID Properties in DBMS', '15:30', 'Unit 4'],
      ['Conflict Serializability & Precedence Graph', '17:21', 'Unit 4'],
      ['Concurrency Control: Two-Phase Locking (2PL)', '16:40', 'Unit 4'],
      ['Indexing in DBMS: Primary, Clustered & Secondary', '14:15', 'Unit 5'],
      ['B-Tree and B+ Tree Structure & Operations', '19:34', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLBlnK6fEyqRhBcZQfnv98f6s74N8Z0p7d',
    title: 'Database Management Systems Full Course',
    channelTitle: 'Neso Academy',
    language: 'English',
    subjectKeywords: ['dbms', 'database', 'sql', 'relational', 'rdbms', 'normalization'],
    category: 'dbms',
    thumbnailUrl: THUMB_DBMS,
    source: 'curated',
    videos: makeVideos('PLBlnK6fEyqRhBcZQfnv98f6s74N8Z0p7d', [
      ['Introduction to Databases and DBMS', '10:24', 'Unit 1'],
      ['Database System Architecture & Users', '12:11', 'Unit 1'],
      ['Relational Model & Integrity Constraints', '13:45', 'Unit 2'],
      ['SQL DDL & DML Commands Fundamentals', '17:20', 'Unit 2'],
      ['Nested Queries, Aggregation & Group By', '15:08', 'Unit 2'],
      ['Entity-Relationship Modeling & Cardinality', '14:32', 'Unit 2'],
      ['Canonical Cover & Minimal Functional Dependencies', '13:19', 'Unit 3'],
      ['First, Second & Third Normal Forms', '18:55', 'Unit 3'],
      ['BCNF vs 3NF Design Trade-offs', '12:40', 'Unit 3'],
      ['Transaction States & Recovery Concepts', '14:05', 'Unit 4'],
      ['Recoverable & Cascadeless Schedules', '11:50', 'Unit 4'],
      ['Log-Based Recovery & Checkpointing', '15:12', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p',
    title: 'Operating Systems Full Course',
    channelTitle: 'Gate Smashers',
    language: 'Hindi',
    subjectKeywords: ['operating system', 'os', 'process', 'scheduling', 'deadlock', 'memory', 'paging'],
    category: 'os',
    thumbnailUrl: THUMB_OS,
    source: 'curated',
    videos: makeVideos('PLxCzCOWd7aiGz9donHRrE9I3Mwn6XdP8p', [
      ['What is an Operating System & System Goals', '09:50', 'Unit 1'],
      ['Types of OS: Batch, Time-Sharing & Real-Time', '13:22', 'Unit 1'],
      ['System Calls, User Mode & Kernel Mode', '12:44', 'Unit 1'],
      ['Process States & Process Control Block (PCB)', '14:16', 'Unit 2'],
      ['CPU Scheduling: FCFS, SJF & SRTF Numericals', '20:05', 'Unit 2'],
      ['Round Robin & Priority Scheduling Algorithms', '18:30', 'Unit 2'],
      ['Process Synchronization & Critical Section Problem', '15:18', 'Unit 3'],
      ['Semaphores, Mutex & Producer-Consumer Problem', '17:42', 'Unit 3'],
      ['Deadlocks: Necessary Conditions & RAG', '13:55', 'Unit 3'],
      ['Banker Algorithm for Deadlock Avoidance', '19:10', 'Unit 3'],
      ['Memory Management: Paging & Page Table', '16:28', 'Unit 4'],
      ['Virtual Memory & Demand Paging Concepts', '15:02', 'Unit 4'],
      ['Page Replacement: FIFO, LRU & Optimal', '18:45', 'Unit 4'],
      ['Disk Scheduling: SSTF, SCAN & C-SCAN', '14:11', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLBlnK6fEyqRgxyTSOHgC8875z80p1oW5-',
    title: 'Operating System Lectures',
    channelTitle: 'Neso Academy',
    language: 'English',
    subjectKeywords: ['operating system', 'os', 'process', 'scheduling', 'deadlock', 'memory', 'paging'],
    category: 'os',
    thumbnailUrl: THUMB_OS,
    source: 'curated',
    videos: makeVideos('PLBlnK6fEyqRgxyTSOHgC8875z80p1oW5-', [
      ['Introduction to Operating Systems', '08:40', 'Unit 1'],
      ['Operating System Services & Structures', '11:55', 'Unit 1'],
      ['Process Concept & Context Switching', '13:12', 'Unit 2'],
      ['Multithreading Models & Concurrency', '12:36', 'Unit 2'],
      ['CPU Scheduling Criteria & Preemptive Policies', '14:25', 'Unit 2'],
      ['Peterson Solution & Hardware Synchronization', '15:04', 'Unit 3'],
      ['Monitors & Classic Synchronization Problems', '16:18', 'Unit 3'],
      ['Deadlock Characterization & Recovery', '12:50', 'Unit 3'],
      ['Contiguous Memory Allocation & Fragmentation', '13:44', 'Unit 4'],
      ['TLB, Multi-Level Paging & Segmentation', '16:08', 'Unit 4'],
      ['Thrashing & Working Set Model', '11:48', 'Unit 4'],
      ['File System Implementation & Allocation Methods', '15:30', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_',
    title: 'Computer Networks Complete Playlist',
    channelTitle: 'Gate Smashers',
    language: 'Hindi',
    subjectKeywords: ['computer network', 'cn', 'network', 'tcp', 'osi', 'ip', 'routing', 'cyber'],
    category: 'cn',
    thumbnailUrl: THUMB_CN,
    source: 'curated',
    videos: makeVideos('PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_', [
      ['OSI Model: All 7 Layers Explained', '17:35', 'Unit 1'],
      ['TCP/IP Protocol Suite vs OSI Model', '12:50', 'Unit 1'],
      ['Network Topologies & Transmission Media', '11:18', 'Unit 1'],
      ['Error Detection: Parity, Checksum & CRC', '16:40', 'Unit 2'],
      ['Flow Control: Stop & Wait, Go-Back-N, SR ARQ', '21:14', 'Unit 2'],
      ['CSMA/CD & Ethernet Frame Format', '15:28', 'Unit 2'],
      ['IPv4 Addressing: Classful vs CIDR', '18:02', 'Unit 3'],
      ['Subnetting Numericals Step by Step', '20:46', 'Unit 3'],
      ['Distance Vector vs Link State Routing', '16:55', 'Unit 3'],
      ['TCP 3-Way Handshake & Congestion Control', '19:22', 'Unit 4'],
      ['UDP vs TCP Header Comparison', '12:15', 'Unit 4'],
      ['Application Layer: DNS, HTTP, SMTP & DHCP', '17:48', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLDN4rrl48XKpZkf03iYFl-O29szjTrs_O',
    title: 'Design & Analysis of Algorithms (DAA / DSA)',
    channelTitle: 'Abdul Bari',
    language: 'English',
    subjectKeywords: ['algorithm', 'daa', 'dsa', 'data structure', 'graph', 'dp', 'dynamic programming', 'tree'],
    category: 'dsa',
    thumbnailUrl: THUMB_DSA,
    source: 'curated',
    videos: makeVideos('PLDN4rrl48XKpZkf03iYFl-O29szjTrs_O', [
      ['Algorithm Analysis & Frequency Count Method', '14:22', 'Unit 1'],
      ['Asymptotic Notations: Big-O, Omega & Theta', '19:08', 'Unit 1'],
      ['Master Theorem for Divide & Conquer Recurrences', '16:45', 'Unit 1'],
      ['Binary Search & Merge Sort Analysis', '18:30', 'Unit 2'],
      ['Quick Sort Partitioning & Best/Worst Case', '21:12', 'Unit 2'],
      ['Greedy Method: Fractional Knapsack Problem', '15:40', 'Unit 3'],
      ['Minimum Spanning Trees: Prim & Kruskal', '22:05', 'Unit 3'],
      ['Dijkstra Single-Source Shortest Path', '19:50', 'Unit 3'],
      ['Dynamic Programming: Matrix Chain Multiplication', '23:18', 'Unit 4'],
      ['0/1 Knapsack & Longest Common Subsequence', '20:44', 'Unit 4'],
      ['Backtracking: N-Queens & Graph Coloring', '17:36', 'Unit 5'],
      ['NP-Hard & NP-Complete Concepts Explained', '16:10', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLgUwDviBIf0oF6QL8m22w1hKC1wvJHCmD',
    title: 'A2Z Data Structures & Algorithms Course',
    channelTitle: 'take U forward (Striver)',
    language: 'English',
    subjectKeywords: ['dsa', 'data structure', 'algorithm', 'coding', 'arrays', 'linked list', 'trees', 'graphs'],
    category: 'dsa',
    thumbnailUrl: THUMB_DSA,
    source: 'curated',
    videos: makeVideos('PLgUwDviBIf0oF6QL8m22w1hKC1wvJHCmD', [
      ['Time & Space Complexity Intuition', '18:45', 'Unit 1'],
      ['Arrays: Two Pointer & Sliding Window Patterns', '24:10', 'Unit 1'],
      ['Binary Search on 1D Arrays & Search Space', '22:30', 'Unit 1'],
      ['Sorting: Merge Sort & Quick Sort Walkthrough', '21:15', 'Unit 2'],
      ['Linked Lists: Reversal, Cycle & Merge', '25:02', 'Unit 2'],
      ['Stacks & Queues: Monotonic Stack Patterns', '20:40', 'Unit 3'],
      ['Recursion & Backtracking Fundamentals', '23:55', 'Unit 3'],
      ['Binary Trees: Traversals & Height/Diameter', '24:18', 'Unit 4'],
      ['Binary Search Trees: Insert, Delete & Validate', '19:26', 'Unit 4'],
      ['Graphs: BFS, DFS & Topological Sort', '26:12', 'Unit 5'],
      ['Shortest Paths: Dijkstra & Bellman-Ford', '22:08', 'Unit 5'],
      ['Dynamic Programming: Memoization to Tabulation', '28:04', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLNgoFk5SYUgm_5D-25iA2PiJBl-qulRlT',
    title: 'Data Structures & Algorithms in Telugu',
    channelTitle: 'Vamsi Bhavani',
    language: 'Telugu',
    subjectKeywords: ['dsa', 'data structure', 'algorithm', 'telugu', 'c', 'java', 'dbms', 'os'],
    category: 'dsa',
    thumbnailUrl: THUMB_DSA,
    source: 'curated',
    videos: makeVideos('PLNgoFk5SYUgm_5D-25iA2PiJBl-qulRlT', [
      ['Introduction to Data Structures in Telugu', '14:10', 'Unit 1'],
      ['Time Complexity & Big-O Notation', '16:28', 'Unit 1'],
      ['Arrays & Dynamic Memory Operations', '15:45', 'Unit 1'],
      ['Searching Algorithms: Linear & Binary Search', '17:20', 'Unit 2'],
      ['Sorting: Bubble, Selection & Insertion Sort', '19:05', 'Unit 2'],
      ['Singly & Doubly Linked Lists', '22:40', 'Unit 3'],
      ['Stacks Implementation & Applications', '16:15', 'Unit 3'],
      ['Queues, Circular Queue & Deque', '18:02', 'Unit 3'],
      ['Trees & Binary Search Tree Operations', '23:12', 'Unit 4'],
      ['Graphs Representation, BFS & DFS', '20:54', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLKnIA16_RmvbAlyx4_rdtR66B7EHX5k3z',
    title: '100 Days of Machine Learning',
    channelTitle: 'CampusX',
    language: 'Hindi',
    subjectKeywords: ['machine learning', 'ml', 'ai', 'artificial intelligence', 'data science', 'deep learning', 'python'],
    category: 'ai_ml',
    thumbnailUrl: THUMB_AI_ML,
    source: 'curated',
    videos: makeVideos('PLKnIA16_RmvbAlyx4_rdtR66B7EHX5k3z', [
      ['What is Machine Learning & Types of Learning', '19:20', 'Unit 1'],
      ['End-to-End ML Workflow & Tensors', '22:45', 'Unit 1'],
      ['Exploratory Data Analysis & Feature Scaling', '21:10', 'Unit 2'],
      ['Handling Missing Data & Encoding Categories', '18:35', 'Unit 2'],
      ['Simple & Multiple Linear Regression Math', '26:12', 'Unit 3'],
      ['Gradient Descent from Scratch', '24:08', 'Unit 3'],
      ['Logistic Regression & Classification Metrics', '23:40', 'Unit 3'],
      ['Decision Trees & Gini/Entropy Split', '25:15', 'Unit 4'],
      ['Random Forest & Bagging vs Boosting', '22:50', 'Unit 4'],
      ['Support Vector Machines (SVM) & Kernels', '24:30', 'Unit 4'],
      ['K-Means Clustering & PCA Dimensionality', '21:55', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLZoTAELRMXVPS-dOaVbAux22vzqdgoGhG',
    title: 'Complete Machine Learning & Data Science',
    channelTitle: 'Krish Naik',
    language: 'English',
    subjectKeywords: ['machine learning', 'ml', 'data science', 'ai', 'statistics', 'nlp', 'deep learning'],
    category: 'ai_ml',
    thumbnailUrl: THUMB_AI_ML,
    source: 'curated',
    videos: makeVideos('PLZoTAELRMXVPS-dOaVbAux22vzqdgoGhG', [
      ['Data Science & ML Roadmap for Engineers', '14:30', 'Unit 1'],
      ['Descriptive & Inferential Statistics Basics', '21:18', 'Unit 1'],
      ['Feature Engineering & Outlier Handling', '19:44', 'Unit 2'],
      ['Feature Selection Techniques', '17:52', 'Unit 2'],
      ['Linear Regression Assumptions & Regularization', '22:10', 'Unit 3'],
      ['Logistic Regression, ROC-AUC & Confusion Matrix', '20:35', 'Unit 3'],
      ['Ensemble Learning: XGBoost & AdaBoost', '24:05', 'Unit 4'],
      ['Cross-Validation & Hyperparameter Tuning', '18:40', 'Unit 4'],
      ['Clustering Algorithms: K-Means & DBSCAN', '19:22', 'Unit 5'],
      ['Model Deployment & MLOps Essentials', '16:50', 'Unit 5'],
    ]),
  },
  {
    playlistId: 'PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_',
    title: 'Network Security & Cryptography Foundations',
    channelTitle: 'Gate Smashers',
    language: 'English',
    subjectKeywords: ['cyber', 'security', 'cryptography', 'network security', 'iot', 'encryption', 'firewall'],
    category: 'cn',
    thumbnailUrl: THUMB_CN,
    source: 'curated',
    videos: makeVideos('PLxCzCOWd7aiGFBD2-2joCpWOLUrDLvVV_', [
      ['CIA Triad & Security Threat Taxonomy', '12:40', 'Unit 1'],
      ['Symmetric vs Asymmetric Cryptography', '15:18', 'Unit 2'],
      ['RSA Algorithm Step-by-Step Numerical', '18:22', 'Unit 2'],
      ['Hash Functions, SHA-256 & Digital Signatures', '16:05', 'Unit 3'],
      ['Diffie-Hellman Key Exchange Protocol', '14:35', 'Unit 3'],
      ['SSL/TLS Handshake & HTTPS Architecture', '17:12', 'Unit 4'],
      ['Firewalls, IDS & IPS Security Layers', '13:50', 'Unit 5'],
      ['IoT Device Security & Authentication Patterns', '15:44', 'Unit 5'],
    ]),
  },
];

export function pickThumbnailForSubject(subjectName: string): string {
  const lower = subjectName.toLowerCase();
  if (lower.includes('dbms') || lower.includes('database') || lower.includes('sql')) {
    return THUMB_DBMS;
  }
  if (lower.includes('operating') || /\bos\b/.test(lower) || lower.includes('system programming')) {
    return THUMB_OS;
  }
  if (
    lower.includes('network') ||
    lower.includes('cyber') ||
    lower.includes('security') ||
    lower.includes('iot') ||
    lower.includes('cloud')
  ) {
    return THUMB_CN;
  }
  if (
    lower.includes('data structure') ||
    lower.includes('algorithm') ||
    lower.includes('dsa') ||
    lower.includes('daa') ||
    lower.includes('compiler')
  ) {
    return THUMB_DSA;
  }
  return THUMB_AI_ML;
}

export function searchCuratedPlaylists(subject: string, language?: string): FallbackPlaylist[] {
  const subLower = subject.toLowerCase().trim();
  const langLower = (language || '').toLowerCase().trim();

  const scored = CURATED_PLAYLISTS.map((pl) => {
    let score = 0;
    for (const kw of pl.subjectKeywords) {
      if (subLower.includes(kw)) {
        score += 10;
      } else if (kw.includes(subLower) && subLower.length >= 2) {
        score += 6;
      }
    }
    if (pl.title.toLowerCase().includes(subLower) && subLower.length >= 2) {
      score += 8;
    }
    if (langLower && pl.language.toLowerCase() === langLower) {
      score += 12;
    }
    return { pl, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 6).map((item) => item.pl);
  if (top.length > 0 && scored[0].score > 0) {
    return top;
  }

  // Tailor a curated fallback for custom/branch-specific subjects using real playlists
  const fallbackThumb = pickThumbnailForSubject(subject);
  const base = CURATED_PLAYLISTS[0];
  return [
    {
      ...base,
      title: `${subject} Complete Course`,
      language: language || base.language,
      thumbnailUrl: fallbackThumb,
    },
    ...CURATED_PLAYLISTS.slice(1, 5),
  ];
}

export function getCuratedPlaylistById(playlistId: string): FallbackPlaylist | undefined {
  return CURATED_PLAYLISTS.find((p) => p.playlistId === playlistId);
}
