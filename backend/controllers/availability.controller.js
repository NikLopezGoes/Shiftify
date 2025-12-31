import mongoose from "mongoose";
import { User } from "../models/users.model.js";
import { Shift } from "../models/shifts.model.js";

// Submit availability and create shifts
export const submitAvailability = async (req, res) => {
  try {
    const { userId, date, availability } = req.body;

    // Validate input
    if (!userId || !date || !availability || !Array.isArray(availability)) {
      return res.status(400).json({
        success: false,
        message: "Please provide userId, date, and availability array with day, start, and end times"
      });
    }

    // Find user by userId (numeric) or _id (ObjectId)
    let user;
    if (typeof userId === 'number' || !isNaN(parseInt(userId))) {
      // Try numeric userId first
      user = await User.findOne({ userId: parseInt(userId) });
      // If not found and it looks like an ObjectId, try that
      if (!user && mongoose.Types.ObjectId.isValid(userId)) {
        user = await User.findById(userId);
      }
    } else if (mongoose.Types.ObjectId.isValid(userId)) {
      // Try ObjectId
      user = await User.findById(userId);
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // Auto-assign userId if not already set
    if (!user.userId) {
      const lastUser = await User.findOne().sort({ userId: -1 });
      user.userId = (lastUser?.userId || 0) + 1;
      await user.save();
    }

    // Parse the date
    const availabilityDate = new Date(date);
    if (isNaN(availabilityDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format"
      });
    }

    // Create shifts for each available day
    const createdShifts = [];
    
    for (const slot of availability) {
      const { day, start, end } = slot;

      if (!day || !start || !end) {
        return res.status(400).json({
          success: false,
          message: "Each availability slot must have day, start, and end time"
        });
      }

      // Parse time (HH:mm format) and combine with date
      const [startHour, startMin] = start.split(':').map(Number);
      const [endHour, endMin] = end.split(':').map(Number);

      const shiftStart = new Date(availabilityDate);
      shiftStart.setHours(startHour, startMin, 0, 0);

      const shiftEnd = new Date(availabilityDate);
      shiftEnd.setHours(endHour, endMin, 0, 0);

      // Validate shift times
      if (shiftStart >= shiftEnd) {
        return res.status(400).json({
          success: false,
          message: `${day}: start time must be before end time`
        });
      }

      // Create shift
      const newShift = new Shift({
        worker: user._id,
        startTime: shiftStart,
        endTime: shiftEnd,
        notes: `Availability submitted for ${day}`
      });

      const savedShift = await newShift.save();
      createdShifts.push(savedShift);
    }

    // Add shifts to user's shifts array
    user.shifts.push(...createdShifts.map(s => s._id));
    await user.save();

    res.status(201).json({
      success: true,
      data: {
        userId,
        date,
        shiftsCreated: createdShifts.length,
        shifts: createdShifts
      },
      message: `Availability submitted successfully. ${createdShifts.length} shift(s) created.`
    });
  } catch (error) {
    console.error("Error submitting availability:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to submit availability",
      error: error.message
    });
  }
};

// Get availability for a user
export const getUserAvailability = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid User ID format"
      });
    }

    const user = await User.findById(userId).populate("shifts");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        userName: user.name,
        shiftsCount: user.shifts.length,
        shifts: user.shifts
      },
      message: "User availability retrieved successfully"
    });
  } catch (error) {
    console.error("Error retrieving availability:", error.message);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve availability",
      error: error.message
    });
  }
};
