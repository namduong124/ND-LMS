import mongoose, { Schema, Types } from 'mongoose';

export const CLASS_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CLOSED', 'CANCELLED'] as const;
export type ClassStatus = (typeof CLASS_STATUSES)[number];

export interface IGradeWeights {
  REGULAR: number;
  MIDTERM: number;
  FINAL: number;
  OTHER: number;
}

export const DEFAULT_GRADE_WEIGHTS: IGradeWeights = {
  REGULAR: 20,
  MIDTERM: 30,
  FINAL: 50,
  OTHER: 0
};

export const normalizeGradeWeights = (raw?: Partial<IGradeWeights> | null): IGradeWeights => ({
  REGULAR: typeof raw?.REGULAR === 'number' ? raw.REGULAR : DEFAULT_GRADE_WEIGHTS.REGULAR,
  MIDTERM: typeof raw?.MIDTERM === 'number' ? raw.MIDTERM : DEFAULT_GRADE_WEIGHTS.MIDTERM,
  FINAL: typeof raw?.FINAL === 'number' ? raw.FINAL : DEFAULT_GRADE_WEIGHTS.FINAL,
  OTHER: typeof raw?.OTHER === 'number' ? raw.OTHER : DEFAULT_GRADE_WEIGHTS.OTHER
});

export interface ClassDocument extends mongoose.Document {
  code: string;
  name: string;
  courseId: Types.ObjectId;
  teacherId: Types.ObjectId;
  departmentId?: Types.ObjectId | null;
  room: string;
  startDate: Date;
  endDate: Date;
  maxStudents: number;
  status: ClassStatus;
  gradeWeights: IGradeWeights;
  createdAt: Date;
  updatedAt: Date;
}

const gradeWeightsSubSchema = new Schema<IGradeWeights>(
  {
    REGULAR: { type: Number, default: DEFAULT_GRADE_WEIGHTS.REGULAR, min: 0, max: 100 },
    MIDTERM: { type: Number, default: DEFAULT_GRADE_WEIGHTS.MIDTERM, min: 0, max: 100 },
    FINAL: { type: Number, default: DEFAULT_GRADE_WEIGHTS.FINAL, min: 0, max: 100 },
    OTHER: { type: Number, default: DEFAULT_GRADE_WEIGHTS.OTHER, min: 0, max: 100 }
  },
  { _id: false }
);

const classSchema = new Schema<ClassDocument>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
    room: { type: String, default: '', trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    maxStudents: { type: Number, default: 30, min: 1, max: 200 },
    status: { type: String, enum: CLASS_STATUSES, default: 'OPEN', index: true },
    gradeWeights: { type: gradeWeightsSubSchema, default: () => ({ ...DEFAULT_GRADE_WEIGHTS }) }
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.__v;
        return ret;
      }
    }
  }
);

classSchema.index({ teacherId: 1, status: 1 });
classSchema.index({ courseId: 1, status: 1 });

export const ClassModel = mongoose.model<ClassDocument>('Class', classSchema);
