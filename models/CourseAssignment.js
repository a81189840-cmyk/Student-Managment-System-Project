import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const courseAssignmentSchema = new Schema(
    {
        faculty: { type: Schema.Types.ObjectId, ref: 'Faculty', required: true },
        course: { type: Schema.Types.ObjectId, ref: 'Course', required: true }
    },
    { timestamps: true }
);

courseAssignmentSchema.index({ faculty: 1, course: 1 }, { unique: true });

const CourseAssignment = model('CourseAssignment', courseAssignmentSchema);
export default CourseAssignment;
