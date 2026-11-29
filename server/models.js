import mongoose from 'mongoose';

const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    rollNo: { type: String, trim: true },
    fullName: { type: String, required: true, trim: true },
    role: { type: String, enum: ['student', 'faculty', 'admin'], required: true },
    department: { type: String, default: 'Department of Computer Applications', trim: true },
    batch: { type: String, trim: true },
    passwordHash: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    bookmarkedProjects: [{ type: Schema.Types.ObjectId, ref: 'Project' }],
  },
  { timestamps: true }
);

const ProjectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    abstract: { type: String, required: true, trim: true },
    domain: { type: String, required: true, trim: true },
    applicationSector: { type: String, required: true, trim: true },
    projectType: { type: String, enum: ['Capstone', 'Mini Project'], required: true },
    techStack: [{ type: String, trim: true }],
    batch: { type: String, required: true, trim: true },
    guideId: { type: Schema.Types.ObjectId, ref: 'User' },
    guideName: { type: String, required: true, trim: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    studentName: { type: String, required: true, trim: true },
    studentRollNo: { type: String, trim: true },
    repositoryUrl: { type: String, trim: true },
    reportFileName: { type: String, trim: true },
    reportOriginalName: { type: String, trim: true },
    reportHash: { type: String, trim: true },
    originalityScore: { type: Number, min: 0, max: 100 },
    similarityScore: { type: Number, min: 0, max: 100 },
    matchedProjectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    matchedProjectTitle: { type: String, trim: true },
    originalityAuditMethod: { type: String, trim: true },
    originalityAuditedAt: { type: Date },
    status: {
      type: String,
      enum: ['Pending Review', 'Approved', 'Needs Revision', 'Rejected'],
      default: 'Pending Review',
    },
    facultyFeedback: { type: String, default: 'Awaiting initial evaluation.', trim: true },
    reviewedBy: { type: String, trim: true },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

const TaskSchema = new Schema(
  {
    stepNumber: { type: Number },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedToName: { type: String, required: true, trim: true },
    assignedToRole: { type: String, enum: ['student', 'faculty'], required: true },
    assignedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedByName: { type: String, required: true, trim: true },
    projectTitle: { type: String, trim: true },
    plannedTimeline: { type: String, required: true, trim: true },
    dueDate: { type: String, trim: true },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
    remarks: { type: String, trim: true },
  },
  { timestamps: true }
);

const CategorySchema = new Schema(
  {
    type: {
      type: String,
      enum: ['domain', 'techStack', 'batch', 'academicYear', 'sector'],
      required: true,
    },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

CategorySchema.index({ type: 1, name: 1 }, { unique: true });

export const User = mongoose.model('User', UserSchema);
export const Project = mongoose.model('Project', ProjectSchema);
export const Task = mongoose.model('Task', TaskSchema);
export const Category = mongoose.model('Category', CategorySchema);
