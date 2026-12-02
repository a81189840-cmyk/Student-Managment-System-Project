import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const enrollmentSchema = new Schema(
    {
        student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
        course: { type: Schema.Types.ObjectId, ref: 'Course', required: true }
    },
    { timestamps: true }
);

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ course: 1, createdAt: -1 });

const Enrollment = model('Enrollment', enrollmentSchema);
export default Enrollment;
