import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { connectDatabase } from './server/db.js';
import { User, Project, Task, Category } from './server/models.js';
import { auditProjectOriginality } from './server/originality.js';
import {
  requireAuth,
  requireRole,
  signToken,
  asSafeString,
  isValidHttpUrl,
  escapeRegex,
} from './server/auth.js';
import { seedInitialAcademicData } from './server/seed.js';

const REPORTS_DIR = path.resolve(process.cwd(), 'uploads', 'reports');
fs.mkdirSync(REPORTS_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, REPORTS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() === '.pdf' ? '.pdf' : '';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' ||
      path.extname(file.originalname).toLowerCase() === '.pdf';
    if (!isPdf) {
      cb(new Error('Only PDF project reports are permitted.'));
      return;
    }
    cb(null, true);
  },
});

function sanitizeUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email,
    rollNo: user.rollNo || '',
    fullName: user.fullName,
    role: user.role,
    department: user.department,
    batch: user.batch || '',
    isActive: user.isActive,
    bookmarkedProjects: (user.bookmarkedProjects || []).map((id) => String(id)),
    createdAt: user.createdAt,
  };
}

async function autoSeedFromEnvIfConfigured() {
  const existingCount = await User.countDocuments();
  if (existingCount > 0) return;

  const studentPw = process.env.INITIAL_STUDENT_PASSWORD?.trim() || '';
  const facultyPw = process.env.INITIAL_FACULTY_PASSWORD?.trim() || '';
  const adminPw = process.env.INITIAL_ADMIN_PASSWORD?.trim() || '';

  if (studentPw.length < 6 || facultyPw.length < 6 || adminPw.length < 6) {
    return;
  }

  const [studentHash, facultyHash, adminHash] = await Promise.all([
    bcrypt.hash(studentPw, 12),
    bcrypt.hash(facultyPw, 12),
    bcrypt.hash(adminPw, 12),
  ]);

  const [studentUser, facultyUser, adminUser] = await User.create([
    {
      username: 'student@mca.edu',
      email: 'student@mca.edu',
      rollNo: '26MX308',
      fullName: 'Asina P',
      role: 'student',
      department: 'Department of Computer Applications',
      batch: '2026-2028',
      passwordHash: studentHash,
      isActive: true,
    },
    {
      username: 'dr.ilayaraja@mca.edu',
      email: 'dr.ilayaraja@mca.edu',
      fullName: 'Dr. Ilayaraja N',
      role: 'faculty',
      department: 'Department of Computer Applications',
      passwordHash: facultyHash,
      isActive: true,
    },
    {
      username: 'admin@mca.edu',
      email: 'admin@mca.edu',
      fullName: 'Department Admin',
      role: 'admin',
      department: 'Department of Computer Applications',
      passwordHash: adminHash,
      isActive: true,
    },
  ]);

  await seedInitialAcademicData(studentUser, facultyUser, adminUser);
}

async function startServer() {
  await connectDatabase();
  await autoSeedFromEnvIfConfigured();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Bootstrap status & one-time 3-user provisioning
  app.get('/api/auth/bootstrap-status', async (_req, res) => {
    try {
      const userCount = await User.countDocuments();
      res.json({ initialized: userCount > 0 });
    } catch {
      res.status(500).json({ error: 'Unable to check system initialization status.' });
    }
  });

  app.post('/api/auth/bootstrap', async (req, res) => {
    try {
      const existingCount = await User.countDocuments();
      if (existingCount > 0) {
        res.status(409).json({ error: 'System credentials are already provisioned.' });
        return;
      }

      const studentPassword = asSafeString(req.body?.studentPassword, 128);
      const facultyPassword = asSafeString(req.body?.facultyPassword, 128);
      const adminPassword = asSafeString(req.body?.adminPassword, 128);

      if (
        studentPassword.length < 6 ||
        facultyPassword.length < 6 ||
        adminPassword.length < 6
      ) {
        res.status(400).json({
          error: 'All 3 initial credential passwords must be at least 6 characters.',
        });
        return;
      }

      const [studentHash, facultyHash, adminHash] = await Promise.all([
        bcrypt.hash(studentPassword, 12),
        bcrypt.hash(facultyPassword, 12),
        bcrypt.hash(adminPassword, 12),
      ]);

      const [studentUser, facultyUser, adminUser] = await User.create([
        {
          username: 'student@mca.edu',
          email: 'student@mca.edu',
          rollNo: '26MX308',
          fullName: 'Asina P',
          role: 'student',
          department: 'Department of Computer Applications',
          batch: '2026-2028',
          passwordHash: studentHash,
          isActive: true,
        },
        {
          username: 'dr.ilayaraja@mca.edu',
          email: 'dr.ilayaraja@mca.edu',
          fullName: 'Dr. Ilayaraja N',
          role: 'faculty',
          department: 'Department of Computer Applications',
          passwordHash: facultyHash,
          isActive: true,
        },
        {
          username: 'admin@mca.edu',
          email: 'admin@mca.edu',
          fullName: 'Department Admin',
          role: 'admin',
          department: 'Department of Computer Applications',
          passwordHash: adminHash,
          isActive: true,
        },
      ]);

      await seedInitialAcademicData(studentUser, facultyUser, adminUser);

      res.status(201).json({
        initialized: true,
        accounts: [
          {
            role: 'student',
            username: studentUser.username,
            rollNo: studentUser.rollNo,
            fullName: studentUser.fullName,
          },
          {
            role: 'faculty',
            username: facultyUser.username,
            fullName: facultyUser.fullName,
          },
          {
            role: 'admin',
            username: adminUser.username,
            fullName: adminUser.fullName,
          },
        ],
      });
    } catch (err) {
      console.error('Bootstrap error:', err);
      res.status(500).json({ error: 'Failed to provision initial credentials.' });
    }
  });

  // 2. Authentication
  app.post('/api/auth/login', async (req, res) => {
    try {
      const rawIdentifier = asSafeString(req.body?.username, 120).toLowerCase();
      const identifier = rawIdentifier.includes('·')
        ? rawIdentifier.split('·')[0].trim()
        : rawIdentifier;
      const password = asSafeString(req.body?.password, 128);
      const role = asSafeString(req.body?.role, 20);
      const termsAccepted = req.body?.termsAccepted === true;

      if (!identifier || !password || !['student', 'faculty', 'admin'].includes(role)) {
        res.status(400).json({ error: 'Username, password, and valid role are required.' });
        return;
      }

      if (!termsAccepted) {
        res.status(400).json({ error: 'Please accept the Terms & Conditions to continue.' });
        return;
      }

      const user = await User.findOne({
        role,
        $or: [
          { username: identifier },
          { email: identifier },
          { rollNo: identifier.toUpperCase() },
        ],
      });

      if (!user || !user.isActive) {
        res.status(401).json({ error: 'Invalid credentials for the selected role.' });
        return;
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        res.status(401).json({ error: 'Invalid credentials for the selected role.' });
        return;
      }

      const token = signToken({
        id: user._id.toString(),
        username: user.username,
        role: user.role,
        fullName: user.fullName,
      });

      res.json({
        token,
        user: sanitizeUser(user),
      });
    } catch {
      res.status(500).json({ error: 'Login failed. Please try again.' });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req, res) => {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      res.json({ user: sanitizeUser(user) });
    } catch {
      res.status(500).json({ error: 'Failed to load profile.' });
    }
  });

  // 3. Stats & Categories
  app.get('/api/stats', requireAuth, async (_req, res) => {
    try {
      const [totalProjects, approvedProjects, guideNames, batchNames] = await Promise.all([
        Project.countDocuments(),
        Project.countDocuments({ status: 'Approved' }),
        Project.distinct('guideName'),
        Category.countDocuments({ type: 'batch' }),
      ]);

      const facultyCount = await User.countDocuments({ role: 'faculty', isActive: true });
      const uniqueGuides = Math.max(guideNames.length, facultyCount);
      const verifiedRate =
        totalProjects > 0 ? Math.round((approvedProjects / totalProjects) * 100) : 100;

      res.json({
        archivedProjects: totalProjects,
        approvedProjects,
        facultyGuides: uniqueGuides,
        academicBatches: batchNames,
        verifiedRate,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load repository metrics.' });
    }
  });

  app.get('/api/categories', requireAuth, async (_req, res) => {
    try {
      const [categories, facultyUsers, projectGuides] = await Promise.all([
        Category.find().sort({ name: 1 }),
        User.find({ role: 'faculty', isActive: true }).select('_id fullName username'),
        Project.distinct('guideName'),
      ]);

      const grouped = {
        domain: [],
        techStack: [],
        batch: [],
        academicYear: [],
        sector: [],
      };

      for (const cat of categories) {
        if (grouped[cat.type]) {
          grouped[cat.type].push({ id: cat._id.toString(), name: cat.name });
        }
      }

      const guideSet = new Set(facultyUsers.map((f) => f.fullName));
      for (const g of projectGuides) {
        if (g) guideSet.add(g);
      }

      res.json({
        ...grouped,
        guides: Array.from(guideSet).sort(),
        facultyAccounts: facultyUsers.map((f) => ({
          id: f._id.toString(),
          fullName: f.fullName,
          username: f.username,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load categories.' });
    }
  });

  // 4. Projects (Discovery, Submission, Revision, Faculty Review, Bookmarks)
  app.post(
    '/api/projects/originality-check',
    requireAuth,
    requireRole('student', 'admin'),
    async (req, res) => {
      try {
        const title = asSafeString(req.body?.title, 180);
        const abstract = asSafeString(req.body?.abstract, 3000);
        if (!title || !abstract) {
          res.status(400).json({ error: 'Project title and abstract are required for an audit.' });
          return;
        }

        const archivedProjects = await Project.find({})
          .select('_id title abstract reportHash')
          .lean();
        const audit = auditProjectOriginality(title, abstract, archivedProjects);
        res.json({
          audit: {
            originalityScore: audit.originalityScore,
            similarityScore: audit.similarityScore,
            matchedProjectId: audit.matchedProjectId,
            matchedProjectTitle: audit.matchedProjectTitle,
            auditedAt: audit.auditedAt,
          },
        });
      } catch {
        res.status(500).json({ error: 'Unable to compare this submission with the project archive.' });
      }
    }
  );

  app.get('/api/projects', requireAuth, async (req, res) => {
    try {
      const q = asSafeString(req.query.q, 200);
      const domain = asSafeString(req.query.domain, 100);
      const techStack = asSafeString(req.query.techStack, 100);
      const guideName = asSafeString(req.query.guideName, 100);
      const batch = asSafeString(req.query.batch, 50);
      const projectType = asSafeString(req.query.projectType, 50);
      const status = asSafeString(req.query.status, 50);
      const mineOnly = req.query.mineOnly === 'true';
      const bookmarkedOnly = req.query.bookmarkedOnly === 'true';

      const filter = {};

      if (q) {
        const regex = new RegExp(escapeRegex(q), 'i');
        filter.$or = [
          { title: regex },
          { abstract: regex },
          { domain: regex },
          { applicationSector: regex },
          { techStack: regex },
          { guideName: regex },
          { studentName: regex },
        ];
      }

      if (domain && domain !== 'All Domains') filter.domain = domain;
      if (techStack && techStack !== 'All Technologies') filter.techStack = techStack;
      if (guideName && guideName !== 'All Faculty Guides') filter.guideName = guideName;
      if (batch && batch !== 'All Batches') filter.batch = batch;
      if (projectType && projectType !== 'All Types') filter.projectType = projectType;
      if (status && status !== 'All Statuses') filter.status = status;
      if (mineOnly) filter.studentId = req.user.id;

      if (bookmarkedOnly) {
        const currentUser = await User.findById(req.user.id).select('bookmarkedProjects');
        filter._id = { $in: currentUser?.bookmarkedProjects || [] };
      }

      const projects = await Project.find(filter).sort({ createdAt: -1 });
      res.json({
        projects: projects.map((p) => ({
          id: p._id.toString(),
          title: p.title,
          abstract: p.abstract,
          domain: p.domain,
          applicationSector: p.applicationSector,
          projectType: p.projectType,
          techStack: p.techStack,
          batch: p.batch,
          guideId: p.guideId ? p.guideId.toString() : null,
          guideName: p.guideName,
          studentId: p.studentId.toString(),
          studentName: p.studentName,
          studentRollNo: p.studentRollNo || '',
          repositoryUrl: p.repositoryUrl || '',
          hasReport: Boolean(p.reportFileName),
          reportOriginalName: p.reportOriginalName || '',
          originalityScore: p.originalityScore ?? null,
          similarityScore: p.similarityScore ?? null,
          matchedProjectId: p.matchedProjectId ? p.matchedProjectId.toString() : '',
          matchedProjectTitle: p.matchedProjectTitle || '',
          originalityAuditedAt: p.originalityAuditedAt || null,
          status: p.status,
          facultyFeedback: p.facultyFeedback,
          reviewedBy: p.reviewedBy || '',
          reviewedAt: p.reviewedAt || null,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Failed to search project repository.' });
    }
  });

  app.post(
    '/api/projects',
    requireAuth,
    requireRole('student', 'admin'),
    (req, res, next) => {
      upload.single('reportPdf')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'File upload failed.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      try {
        const title = asSafeString(req.body?.title, 180);
        const abstract = asSafeString(req.body?.abstract, 3000);
        const domain = asSafeString(req.body?.domain, 120);
        const applicationSector =
          asSafeString(req.body?.applicationSector, 120) || 'Academic Research';
        const projectType = asSafeString(req.body?.projectType, 40);
        const batch = asSafeString(req.body?.batch, 40);
        const guideName = asSafeString(req.body?.guideName, 120);
        const techStackRaw = asSafeString(req.body?.techStack, 400);
        const repositoryUrl = asSafeString(req.body?.repositoryUrl, 300);

        if (
          !title ||
          !abstract ||
          !domain ||
          !['Capstone', 'Mini Project'].includes(projectType) ||
          !batch ||
          !guideName ||
          !techStackRaw
        ) {
          res.status(400).json({ error: 'Please complete all required project fields.' });
          return;
        }

        if (repositoryUrl && !isValidHttpUrl(repositoryUrl)) {
          res.status(400).json({ error: 'Repository link must be a valid HTTP or HTTPS URL.' });
          return;
        }

        const techStack = techStackRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 12);

        const currentUser = await User.findById(req.user.id);
        const guideUser = await User.findOne({ role: 'faculty', fullName: guideName });
        const reportHash = req.file
          ? crypto.createHash('sha256').update(fs.readFileSync(req.file.path)).digest('hex')
          : '';
        const archivedProjects = await Project.find({})
          .select('_id title abstract reportHash')
          .lean();
        const originalityAudit = auditProjectOriginality(
          title,
          abstract,
          archivedProjects,
          reportHash
        );

        const project = await Project.create({
          title,
          abstract,
          domain,
          applicationSector,
          projectType,
          techStack,
          batch,
          guideId: guideUser?._id,
          guideName,
          studentId: req.user.id,
          studentName: currentUser?.fullName || req.user.fullName,
          studentRollNo: currentUser?.rollNo || '',
          repositoryUrl,
          reportFileName: req.file?.filename,
          reportOriginalName: req.file?.originalname,
          reportHash,
          originalityScore: originalityAudit.originalityScore,
          similarityScore: originalityAudit.similarityScore,
          matchedProjectId: originalityAudit.matchedProjectId || undefined,
          matchedProjectTitle: originalityAudit.matchedProjectTitle,
          originalityAuditMethod: originalityAudit.auditMethod,
          originalityAuditedAt: originalityAudit.auditedAt,
          status: 'Pending Review',
          facultyFeedback: 'Awaiting initial evaluation.',
        });

        res.status(201).json({
          project: {
            id: project._id.toString(),
            title: project.title,
            status: project.status,
            audit: {
              originalityScore: project.originalityScore,
              similarityScore: project.similarityScore,
              matchedProjectTitle: project.matchedProjectTitle,
            },
          },
        });
      } catch {
        res.status(500).json({ error: 'Failed to submit project deliverable.' });
      }
    }
  );

  app.put(
    '/api/projects/:id',
    requireAuth,
    requireRole('student', 'admin'),
    async (req, res) => {
      try {
        const project = await Project.findById(req.params.id);
        if (!project) {
          res.status(404).json({ error: 'Project submission not found.' });
          return;
        }

        if (
          req.user.role !== 'admin' &&
          project.studentId.toString() !== req.user.id
        ) {
          res.status(403).json({ error: 'You can only revise your own project submissions.' });
          return;
        }

        const title = asSafeString(req.body?.title, 180);
        const abstract = asSafeString(req.body?.abstract, 3000);
        const repositoryUrl = asSafeString(req.body?.repositoryUrl, 300);
        const techStackRaw = asSafeString(req.body?.techStack, 400);

        if (repositoryUrl && !isValidHttpUrl(repositoryUrl)) {
          res.status(400).json({ error: 'Repository link must be a valid HTTP or HTTPS URL.' });
          return;
        }

        if (title) project.title = title;
        if (abstract) project.abstract = abstract;
        if (repositoryUrl !== undefined) project.repositoryUrl = repositoryUrl;
        if (techStackRaw) {
          project.techStack = techStackRaw
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 12);
        }

        const archivedProjects = await Project.find({ _id: { $ne: project._id } })
          .select('_id title abstract reportHash')
          .lean();
        const originalityAudit = auditProjectOriginality(
          project.title,
          project.abstract,
          archivedProjects,
          project.reportHash || ''
        );
        project.originalityScore = originalityAudit.originalityScore;
        project.similarityScore = originalityAudit.similarityScore;
        project.matchedProjectId = originalityAudit.matchedProjectId || undefined;
        project.matchedProjectTitle = originalityAudit.matchedProjectTitle;
        project.originalityAuditMethod = originalityAudit.auditMethod;
        project.originalityAuditedAt = originalityAudit.auditedAt;

        project.status = 'Pending Review';
        project.facultyFeedback = 'Revised and resubmitted for faculty verification.';
        await project.save();

        res.json({ ok: true, status: project.status });
      } catch {
        res.status(500).json({ error: 'Failed to update project submission.' });
      }
    }
  );

  app.patch(
    '/api/projects/:id/review',
    requireAuth,
    requireRole('faculty', 'admin'),
    async (req, res) => {
      try {
        const status = asSafeString(req.body?.status, 40);
        const facultyFeedback = asSafeString(req.body?.facultyFeedback, 1000);

        if (!['Pending Review', 'Approved', 'Needs Revision', 'Rejected'].includes(status)) {
          res.status(400).json({ error: 'Invalid review status value.' });
          return;
        }

        const project = await Project.findById(req.params.id);
        if (!project) {
          res.status(404).json({ error: 'Project not found.' });
          return;
        }

        project.status = status;
        project.facultyFeedback = facultyFeedback || 'Reviewed by faculty guide.';
        project.reviewedBy = req.user.fullName;
        project.reviewedAt = new Date();
        await project.save();

        res.json({
          project: {
            id: project._id.toString(),
            status: project.status,
            facultyFeedback: project.facultyFeedback,
            reviewedBy: project.reviewedBy,
            reviewedAt: project.reviewedAt,
          },
        });
      } catch {
        res.status(500).json({ error: 'Failed to save faculty evaluation.' });
      }
    }
  );

  app.post('/api/projects/:id/bookmark', requireAuth, async (req, res) => {
    try {
      const project = await Project.findById(req.params.id).select('_id');
      if (!project) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      const user = await User.findById(req.user.id);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }

      const idx = user.bookmarkedProjects.findIndex((id) => id.toString() === project._id.toString());
      let bookmarked = false;
      if (idx >= 0) {
        user.bookmarkedProjects.splice(idx, 1);
        bookmarked = false;
      } else {
        user.bookmarkedProjects.push(project._id);
        bookmarked = true;
      }
      await user.save();

      res.json({
        bookmarked,
        bookmarkedProjects: user.bookmarkedProjects.map((id) => id.toString()),
      });
    } catch {
      res.status(500).json({ error: 'Failed to toggle bookmark.' });
    }
  });

  app.get('/api/projects/:id/report', requireAuth, async (req, res) => {
    try {
      const project = await Project.findById(req.params.id).select('reportFileName reportOriginalName');
      if (!project || !project.reportFileName) {
        res.status(404).json({ error: 'No PDF report attached to this project.' });
        return;
      }

      const safeFileName = path.basename(project.reportFileName);
      const resolvedPath = path.resolve(REPORTS_DIR, safeFileName);
      if (!resolvedPath.startsWith(REPORTS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
        res.status(404).json({ error: 'Report file not found on server.' });
        return;
      }

      res.download(resolvedPath, project.reportOriginalName || 'project-report.pdf');
    } catch {
      res.status(500).json({ error: 'Unable to download project report.' });
    }
  });

  // 5. Tasks (CRITICAL RBAC: Standard users can ONLY view their assigned tasks!)
  app.get('/api/tasks', requireAuth, async (req, res) => {
    try {
      const query = req.user.role === 'admin' ? {} : { assignedTo: req.user.id };
      const tasks = await Task.find(query).sort({ stepNumber: 1, createdAt: -1 });

      res.json({
        readOnly: req.user.role !== 'admin',
        tasks: tasks.map((t) => ({
          id: t._id.toString(),
          stepNumber: t.stepNumber || null,
          title: t.title,
          description: t.description,
          assignedTo: t.assignedTo.toString(),
          assignedToName: t.assignedToName,
          assignedToRole: t.assignedToRole,
          assignedByName: t.assignedByName,
          projectTitle: t.projectTitle || '',
          plannedTimeline: t.plannedTimeline,
          dueDate: t.dueDate || '',
          priority: t.priority,
          status: t.status,
          remarks: t.remarks || '',
          createdAt: t.createdAt,
        })),
      });
    } catch {
      res.status(500).json({ error: 'Failed to load assigned tasks.' });
    }
  });

  // 6. Admin-Only Routes: Upload/Create User Credentials, Manage Tasks, Manage Categories
  app.get(
    '/api/admin/users',
    requireAuth,
    requireRole('admin'),
    async (_req, res) => {
      try {
        const users = await User.find().sort({ createdAt: -1 });
        res.json({ users: users.map(sanitizeUser) });
      } catch {
        res.status(500).json({ error: 'Failed to load user directory.' });
      }
    }
  );

  app.post(
    '/api/admin/users',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        const username = asSafeString(req.body?.username, 120).toLowerCase();
        const email = asSafeString(req.body?.email, 120).toLowerCase() || username;
        const fullName = asSafeString(req.body?.fullName, 120);
        const role = asSafeString(req.body?.role, 20);
        const rollNo = asSafeString(req.body?.rollNo, 30).toUpperCase();
        const batch = asSafeString(req.body?.batch, 40);
        const password = asSafeString(req.body?.password, 128);

        if (!username || !fullName || !['student', 'faculty', 'admin'].includes(role)) {
          res.status(400).json({ error: 'Username, full name, and valid role are required.' });
          return;
        }

        if (password.length < 6) {
          res.status(400).json({ error: 'Password must be at least 6 characters.' });
          return;
        }

        const exists = await User.findOne({ username });
        if (exists) {
          res.status(409).json({ error: `Username "${username}" already exists.` });
          return;
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const created = await User.create({
          username,
          email,
          rollNo: rollNo || undefined,
          fullName,
          role,
          department: 'Department of Computer Applications',
          batch: batch || undefined,
          passwordHash,
          isActive: true,
        });

        res.status(201).json({ user: sanitizeUser(created) });
      } catch {
        res.status(500).json({ error: 'Failed to create user credential.' });
      }
    }
  );

  app.post(
    '/api/admin/users/bulk',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        const records = req.body?.records;
        if (!Array.isArray(records) || records.length === 0 || records.length > 200) {
          res.status(400).json({
            error: 'Provide between 1 and 200 user credential records to upload.',
          });
          return;
        }

        const created = [];
        const skipped = [];

        for (const raw of records) {
          const username = asSafeString(raw?.username, 120).toLowerCase();
          const email = asSafeString(raw?.email, 120).toLowerCase() || username;
          const fullName = asSafeString(raw?.fullName, 120);
          const role = asSafeString(raw?.role, 20).toLowerCase();
          const rollNo = asSafeString(raw?.rollNo, 30).toUpperCase();
          const batch = asSafeString(raw?.batch, 40);
          const password = asSafeString(raw?.password, 128);

          if (!username || !fullName || !['student', 'faculty', 'admin'].includes(role)) {
            skipped.push({
              username: username || '(missing)',
              reason: 'Missing username, full name, or valid role (student/faculty/admin).',
            });
            continue;
          }

          if (password.length < 6) {
            skipped.push({
              username,
              reason: 'Password must be at least 6 characters.',
            });
            continue;
          }

          const existing = await User.findOne({ username });
          if (existing) {
            skipped.push({ username, reason: 'Username already registered.' });
            continue;
          }

          const passwordHash = await bcrypt.hash(password, 12);
          const user = await User.create({
            username,
            email,
            rollNo: rollNo || undefined,
            fullName,
            role,
            department: 'Department of Computer Applications',
            batch: batch || undefined,
            passwordHash,
            isActive: true,
          });
          created.push(sanitizeUser(user));
        }

        res.status(201).json({
          createdCount: created.length,
          skippedCount: skipped.length,
          created,
          skipped,
        });
      } catch {
        res.status(500).json({ error: 'Bulk credential upload failed.' });
      }
    }
  );

  app.patch(
    '/api/admin/users/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        if (req.params.id === req.user.id && req.body?.isActive === false) {
          res.status(400).json({ error: 'You cannot deactivate your own active admin session.' });
          return;
        }

        const user = await User.findById(req.params.id);
        if (!user) {
          res.status(404).json({ error: 'User not found.' });
          return;
        }

        if (typeof req.body?.isActive === 'boolean') {
          user.isActive = req.body.isActive;
        }
        await user.save();
        res.json({ user: sanitizeUser(user) });
      } catch {
        res.status(500).json({ error: 'Failed to update user account.' });
      }
    }
  );

  app.post(
    '/api/admin/tasks',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        const title = asSafeString(req.body?.title, 180);
        const description = asSafeString(req.body?.description, 1000);
        const assignedTo = asSafeString(req.body?.assignedTo, 60);
        const plannedTimeline = asSafeString(req.body?.plannedTimeline, 100);
        const projectTitle = asSafeString(req.body?.projectTitle, 180);
        const priority = asSafeString(req.body?.priority, 20);
        const remarks = asSafeString(req.body?.remarks, 500);

        if (!title || !description || !assignedTo || !plannedTimeline) {
          res.status(400).json({
            error: 'Task title, description, assignee, and timeline are required.',
          });
          return;
        }

        const targetUser = await User.findById(assignedTo);
        if (!targetUser || targetUser.role === 'admin') {
          res.status(400).json({
            error: 'Tasks can only be assigned to registered student or faculty users.',
          });
          return;
        }

        const existingTaskCount = await Task.countDocuments({ assignedTo: targetUser._id });
        const task = await Task.create({
          stepNumber: existingTaskCount + 1,
          title,
          description,
          assignedTo: targetUser._id,
          assignedToName: targetUser.fullName,
          assignedToRole: targetUser.role,
          assignedBy: req.user.id,
          assignedByName: req.user.fullName,
          projectTitle: projectTitle || 'Departmental Assignment',
          plannedTimeline,
          priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
          status: 'Pending',
          remarks,
        });

        res.status(201).json({
          task: {
            id: task._id.toString(),
            stepNumber: task.stepNumber,
            title: task.title,
            description: task.description,
            assignedTo: task.assignedTo.toString(),
            assignedToName: task.assignedToName,
            assignedToRole: task.assignedToRole,
            assignedByName: task.assignedByName,
            projectTitle: task.projectTitle,
            plannedTimeline: task.plannedTimeline,
            priority: task.priority,
            status: task.status,
            remarks: task.remarks || '',
          },
        });
      } catch {
        res.status(500).json({ error: 'Failed to assign task.' });
      }
    }
  );

  app.patch(
    '/api/admin/tasks/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        const status = asSafeString(req.body?.status, 30);
        const remarks = asSafeString(req.body?.remarks, 500);
        if (!['Pending', 'In Progress', 'Completed'].includes(status)) {
          res.status(400).json({ error: 'Invalid task status.' });
          return;
        }

        const task = await Task.findByIdAndUpdate(
          req.params.id,
          { status, ...(remarks ? { remarks } : {}) },
          { new: true }
        );
        if (!task) {
          res.status(404).json({ error: 'Task not found.' });
          return;
        }

        res.json({ ok: true, status: task.status });
      } catch {
        res.status(500).json({ error: 'Failed to update task.' });
      }
    }
  );

  app.delete(
    '/api/admin/tasks/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        await Task.findByIdAndDelete(req.params.id);
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'Failed to delete task.' });
      }
    }
  );

  app.post(
    '/api/admin/categories',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        const type = asSafeString(req.body?.type, 30);
        const name = asSafeString(req.body?.name, 100);
        if (
          !['domain', 'techStack', 'batch', 'academicYear', 'sector'].includes(type) ||
          !name
        ) {
          res.status(400).json({ error: 'Valid category type and name are required.' });
          return;
        }

        const created = await Category.create({ type, name });
        res.status(201).json({ id: created._id.toString(), type: created.type, name: created.name });
      } catch {
        res.status(409).json({ error: 'Category already exists or invalid.' });
      }
    }
  );

  app.delete(
    '/api/admin/categories/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      try {
        await Category.findByIdAndDelete(req.params.id);
        res.json({ ok: true });
      } catch {
        res.status(500).json({ error: 'Failed to remove category.' });
      }
    }
  );

  // Serve Vite middleware in dev, or built dist in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        watch: {
          ignored: ['**/data/**', '**/uploads/**', '**/node_modules/**'],
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`STDREPO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
