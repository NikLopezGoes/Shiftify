
import mongoose from "mongoose";
import { Shift } from "../models/shifts.model.js";


export const getShifts = async (req, res) => {
    try {
        const shifts = await Shift.find({}).populate("worker");
        res.status(200).json({ 
            success: true, 
            data: shifts,
            count: shifts.length 
        });
    } catch (error) {
        console.error("error in fetching shifts:", error.message);
        res.status(500).json({ 
            success: false, 
            message: "Failed to fetch shifts",
            error: error.message 
        });
    }
};

export const createShifts = async (req, res) => {
    const {worker, shifts} = req.body;
    if (!worker || !shifts || !Array.isArray(shifts)) {
        return res.status(400).json({ 
            success: false, 
            message: "Please provide worker ID and array of shifts with startTime and endTime" 
        });
    }
    try {
        const newShifts = shifts.map(shift => ({
            worker,
            startTime: new Date(shift.startTime),
            endTime: new Date(shift.endTime),
            notes: shift.notes || ""
        }));

        const savedShifts = await Shift.insertMany(newShifts); // bulk insert
        res.status(201).json({ 
            success: true, 
            data: savedShifts,
            message: "Shifts created successfully",
            count: savedShifts.length 
        });
    } catch (error) {
        console.error("Error creating shifts:", error.message);
        res.status(500).json({ 
            success: false, 
            message: "Failed to create shifts",
            error: error.message 
        });
    }
};

export const updateShifts = async (req, res) => {
    const { id } = req.params;
    const { worker, startTime, endTime, notes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ 
            success: false, 
            message: "Invalid Shift ID format" 
        });
    }

    try {
        const updatedShift = await Shift.findByIdAndUpdate(
            id,
            {
                worker,
                startTime: startTime ? new Date(startTime) : undefined,
                endTime: endTime ? new Date(endTime) : undefined,
                notes,
            },
            { new: true, runValidators: true }
        ).populate("worker");
        
        if (!updatedShift) {
            return res.status(404).json({ 
                success: false, 
                message: "Shift not found" 
            });
        }
        
        res.status(200).json({ 
            success: true, 
            data: updatedShift,
            message: "Shift updated successfully" 
        });
    } catch (error) {
        console.error("Error updating shift:", error.message);
        res.status(500).json({ 
            success: false, 
            message: "Failed to update shift",
            error: error.message 
        });
    }
};

export const deleteShifts = async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ 
            success: false, 
            message: "Invalid Shift ID format" 
        });
    }

    try {
        const deletedShift = await Shift.findByIdAndDelete(id);
        
        if (!deletedShift) {
            return res.status(404).json({ 
                success: false, 
                message: "Shift not found" 
            });
        }
        
        res.status(200).json({ 
            success: true, 
            message: "Shift deleted successfully",
            deletedId: id 
        });
    } catch (error) {
        console.error("error in deleting shift:", error.message);
        res.status(500).json({ 
            success: false, 
            message: "Failed to delete shift",
            error: error.message 
        });
    }
};



// export const createShift = async (req, res) => {
//     const shift = req.body; 

//     if (!shifts) {
//         return res.status(400).json({ success: false, message: "Please provide all fields" });
//     }
//     const newShift = new ShiftSchema(shift);

//     try {
//         await newShift.save();
//         res.status(201).json({ success: true, data: newUsers });
//     } catch (error) {
//         console.error("Error in Create product:", error.message);
//         res.status(500).json({ success: false, message: "Server Error" });
//     }
// };
