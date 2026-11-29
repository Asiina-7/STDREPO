import { Category, Project, Task } from './models.js';

export async function seedInitialAcademicData(studentUser, facultyUser, adminUser) {
  const existingCategories = await Category.countDocuments();
  if (existingCategories === 0) {
    const categories = [
      // Domains
      { type: 'domain', name: 'Healthcare & IoT' },
      { type: 'domain', name: 'Blockchain & Web3' },
      { type: 'domain', name: 'Cloud & Distributed Systems' },
      { type: 'domain', name: 'AI / Machine Learning' },
      { type: 'domain', name: 'Cybersecurity & Forensics' },
      { type: 'domain', name: 'Full-Stack Web Systems' },
      // Tech Stacks
      { type: 'techStack', name: 'React' },
      { type: 'techStack', name: 'Node.js' },
      { type: 'techStack', name: 'Express.js' },
      { type: 'techStack', name: 'MongoDB' },
      { type: 'techStack', name: 'Python' },
      { type: 'techStack', name: 'FastAPI' },
      { type: 'techStack', name: 'Solidity' },
      { type: 'techStack', name: 'TensorFlow' },
      { type: 'techStack', name: 'Docker' },
      // Batches
      { type: 'batch', name: '2026-2028' },
      { type: 'batch', name: '2024-2026' },
      { type: 'batch', name: '2022-2024' },
      { type: 'batch', name: '2021-2023' },
      // Academic Years
      { type: 'academicYear', name: '2026-2027' },
      { type: 'academicYear', name: '2025-2026' },
      { type: 'academicYear', name: '2024-2025' },
      // Application Sectors
      { type: 'sector', name: 'Healthcare & Diagnostics' },
      { type: 'sector', name: 'FinTech & Decentralized Finance' },
      { type: 'sector', name: 'Enterprise Cloud Infrastructure' },
      { type: 'sector', name: 'Higher Education & EdTech' },
      { type: 'sector', name: 'Smart Campus & Automation' },
    ];
    await Category.insertMany(categories);
  }

  const existingProjects = await Project.countDocuments();
  if (existingProjects === 0) {
    await Project.insertMany([
      {
        title: 'Remote Patient Monitoring IoT Hub',
        abstract:
          'Real-time vital sign telemetry collection and anomaly alert dashboard engineered with edge MQTT ingestion, automated threshold alerts, and clinician review history.',
        domain: 'Healthcare & IoT',
        applicationSector: 'Healthcare & Diagnostics',
        projectType: 'Capstone',
        techStack: ['React', 'Node.js', 'MongoDB'],
        batch: '2022-2024',
        guideId: facultyUser._id,
        guideName: 'Dr. Umarani',
        studentId: studentUser._id,
        studentName: studentUser.fullName,
        studentRollNo: studentUser.rollNo || '26MX308',
        repositoryUrl: 'https://github.com/psg-mca-archive/remote-patient-iot-hub',
        status: 'Pending Review',
        facultyFeedback: 'Submitted for verification.',
      },
      {
        title: 'DeFi Lending Smart Contract',
        abstract:
          'Secure automated collateralized lending protocol on Ethereum testnet featuring liquidations, oracle price feeds, and formal invariant verification checks.',
        domain: 'Blockchain & Web3',
        applicationSector: 'FinTech & Decentralized Finance',
        projectType: 'Capstone',
        techStack: ['Python', 'FastAPI', 'Solidity'],
        batch: '2022-2024',
        guideId: facultyUser._id,
        guideName: 'Dr. Sundar',
        studentId: studentUser._id,
        studentName: studentUser.fullName,
        studentRollNo: studentUser.rollNo || '26MX308',
        repositoryUrl: 'https://github.com/psg-mca-archive/defi-lending-protocol',
        status: 'Needs Revision',
        facultyFeedback: 'Please add more details regarding gas optimization.',
      },
      {
        title: 'Cloud Log Analyzer',
        abstract:
          'Distributed log parsing pipeline built on containerized microservices with real-time anomaly clustering, index compression, and multi-tenant search.',
        domain: 'Cloud & Distributed Systems',
        applicationSector: 'Enterprise Cloud Infrastructure',
        projectType: 'Mini Project',
        techStack: ['Node.js', 'FastAPI', 'Docker'],
        batch: '2021-2023',
        guideId: facultyUser._id,
        guideName: 'Dr. Bhama',
        studentId: studentUser._id,
        studentName: studentUser.fullName,
        studentRollNo: studentUser.rollNo || '26MX308',
        repositoryUrl: 'https://github.com/psg-mca-archive/cloud-log-analyzer',
        status: 'Approved',
        facultyFeedback: 'Excellent architecture and test coverage.',
        reviewedBy: 'Dr. Bhama',
        reviewedAt: new Date('2026-10-15T10:30:00Z'),
      },
      {
        title: 'AI Health Diagnostic System',
        abstract:
          'Automated clinical triage and symptom classification pipeline leveraging domain-tuned transformer embeddings and structured electronic health record scoring.',
        domain: 'AI / Machine Learning',
        applicationSector: 'Healthcare & Diagnostics',
        projectType: 'Capstone',
        techStack: ['Python', 'React', 'TensorFlow'],
        batch: '2026-2028',
        guideId: facultyUser._id,
        guideName: facultyUser.fullName,
        studentId: studentUser._id,
        studentName: studentUser.fullName,
        studentRollNo: studentUser.rollNo || '26MX308',
        repositoryUrl: 'https://github.com/psg-mca-archive/ai-health-diagnostic',
        status: 'Pending Review',
        facultyFeedback: 'Awaiting initial evaluation.',
      },
      {
        title: 'STDREPO — Departmental Academic Project Discovery & Archival Portal',
        abstract:
          'Centralized, searchable knowledge repository consolidating MCA mini-projects and final-year capstones with mandatory faculty quality-gate verification and role-based access control.',
        domain: 'Full-Stack Web Systems',
        applicationSector: 'Higher Education & EdTech',
        projectType: 'Mini Project',
        techStack: ['React', 'Node.js', 'Express.js', 'MongoDB'],
        batch: '2026-2028',
        guideId: facultyUser._id,
        guideName: facultyUser.fullName,
        studentId: studentUser._id,
        studentName: 'Team 6 (Abirami D, Asina P, Kalarani R)',
        studentRollNo: '26MX301 / 26MX308 / 26MX322',
        repositoryUrl: 'https://github.com/psg-mca-archive/stdrepo-portal',
        status: 'Approved',
        facultyFeedback: 'Verified complete MERN stack implementation and RBAC workflow.',
        reviewedBy: facultyUser.fullName,
        reviewedAt: new Date('2026-11-20T09:00:00Z'),
      },
    ]);
  }

  const existingTasks = await Task.countDocuments();
  if (existingTasks === 0) {
    const studentTasks = [
      {
        stepNumber: 1,
        title: 'Project Topic Selection & Problem Identification',
        description: 'Finalize departmental project problem statement addressing scattered academic project storage.',
        plannedTimeline: 'Week 1 – Week 2',
        priority: 'High',
        status: 'Completed',
        remarks: 'Approved by Dr. Ilayaraja N for Team 6 (26MX301, 26MX308, 26MX322).',
      },
      {
        stepNumber: 2,
        title: 'Requirement Analysis & Literature Study',
        description: 'Evaluate existing platforms (GitHub, DSpace Academic Repository) and document functional & non-functional specifications.',
        plannedTimeline: 'Week 3 – Week 4',
        priority: 'High',
        status: 'Completed',
        remarks: 'Comparative gap analysis completed.',
      },
      {
        stepNumber: 3,
        title: 'Preparation of Project Abstract & Design Document',
        description: 'Draft official 26MX17 Web Application Development design document and architectural overview.',
        plannedTimeline: 'Week 5',
        priority: 'Medium',
        status: 'Completed',
        remarks: 'Submitted to Department of Computer Applications.',
      },
      {
        stepNumber: 4,
        title: 'System Design, UML Flow Diagram & Database Schema',
        description: 'Design role-based workflow flowchart and Mongoose schemas for Users, Projects, Tasks, and Categories.',
        plannedTimeline: 'Week 6',
        priority: 'High',
        status: 'Completed',
        remarks: 'Flow diagram and ER schema verified.',
      },
      {
        stepNumber: 5,
        title: 'UI Design using React.js, Tailwind CSS & Motion',
        description: 'Implement STDREPO login portal, Discover search grid, Project Upload panel, and Status tracking interface.',
        plannedTimeline: 'Week 7 – Week 8',
        priority: 'High',
        status: 'In Progress',
        remarks: 'Verify responsive layout and smooth transitions.',
      },
      {
        stepNumber: 6,
        title: 'Database Creation using MongoDB',
        description: 'Configure MongoDB collections, indexes, and role-based credential hashing.',
        plannedTimeline: 'Week 9',
        priority: 'High',
        status: 'Completed',
        remarks: 'MongoDB collections initialized and indexed.',
      },
      {
        stepNumber: 7,
        title: 'Backend Development using Express.js & Node.js',
        description: 'Build RESTful API endpoints for authentication, archival submission, faculty review, and search filtering.',
        plannedTimeline: 'Week 10 – Week 11',
        priority: 'High',
        status: 'In Progress',
        remarks: 'Enforce server-side RBAC on all admin and task endpoints.',
      },
      {
        stepNumber: 8,
        title: 'Integration of Frontend, Backend & Database',
        description: 'Connect React SPA client state with Express API routes and verify PDF report uploads.',
        plannedTimeline: 'Week 12',
        priority: 'Medium',
        status: 'Pending',
        remarks: 'Scheduled after API endpoint verification.',
      },
      {
        stepNumber: 9,
        title: 'Testing & Debugging',
        description: 'Perform end-to-end validation across Student, Faculty, and Admin role permissions.',
        plannedTimeline: 'Week 13',
        priority: 'Medium',
        status: 'Pending',
        remarks: 'Check search latency (< 2 seconds) and security boundaries.',
      },
      {
        stepNumber: 10,
        title: 'Final Documentation & Project Demonstration',
        description: 'Upload final report PDF and present verified repository to departmental evaluation panel.',
        plannedTimeline: 'Week 14',
        priority: 'High',
        status: 'Pending',
        remarks: 'Final review by Dr. Ilayaraja N.',
      },
    ];

    const facultyTasks = [
      {
        stepNumber: 1,
        title: 'Review AI Health Diagnostic System Deliverable',
        description: 'Evaluate submitted abstract, tech stack alignment, and clinical triage pipeline documentation.',
        plannedTimeline: 'Due Nov 30, 2026',
        priority: 'High',
        status: 'Pending',
        remarks: 'Assigned by Department Admin for Quality Gate verification.',
      },
      {
        stepNumber: 2,
        title: 'Verify Revised Gas Optimization Report — DeFi Lending',
        description: 'Inspect updated submission remarks and approve or request additional unit tests.',
        plannedTimeline: 'Due Dec 04, 2026',
        priority: 'Medium',
        status: 'In Progress',
        remarks: 'Student revision pending confirmation.',
      },
      {
        stepNumber: 3,
        title: 'Audit Team 6 (26MX17) Capstone Archival Compliance',
        description: 'Verify source repository link, PDF project report formatting, and batch metadata tags.',
        plannedTimeline: 'Completed Nov 20, 2026',
        priority: 'Low',
        status: 'Completed',
        remarks: 'Approved for permanent departmental archive.',
      },
    ];

    await Task.insertMany([
      ...studentTasks.map((t) => ({
        ...t,
        assignedTo: studentUser._id,
        assignedToName: studentUser.fullName,
        assignedToRole: 'student',
        assignedBy: adminUser._id,
        assignedByName: adminUser.fullName,
        projectTitle: 'STDREPO — 26MX17 Web Application Development',
      })),
      ...facultyTasks.map((t) => ({
        ...t,
        assignedTo: facultyUser._id,
        assignedToName: facultyUser.fullName,
        assignedToRole: 'faculty',
        assignedBy: adminUser._id,
        assignedByName: adminUser.fullName,
        projectTitle: 'Departmental Quality Gate Reviews',
      })),
    ]);
  }
}
