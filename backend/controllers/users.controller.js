import mongoose from "mongoose";
import { User } from "../models/users.model.js";

// Get all users
export const getUsers = async (req, res) => {
  try {
    let users = await User.find({}).populate('shifts');
    
    // Auto-assign userIds to any users that don't have one
    let updated = false;
    for (let user of users) {
      if (!user.userId) {
        const lastUser = await User.findOne({ userId: { $exists: true } }).sort({ userId: -1 });
        user.userId = (lastUser?.userId || 0) + 1;
        await user.save();
        updated = true;
      }
    }
    
    // Refetch if we updated any
    if (updated) {
      users = await User.find({}).populate('shifts');
    }
    
    res.status(200).json({ 
      success: true, 
      data: users,
      count: users.length 
    });
  } catch (error) {
    console.error("error in fetching users:", error.message);
    res.status(500).json({ 
      success: false, 
      message: "Failed to fetch users",
      error: error.message 
    });
  }
};

// Create a user
export const createUsers = async (req, res) => {
  const { name, email, password, isAdmin } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "Please provide name, email, and password" 
    });
  }

  try {
    // Generate the next userId
    const lastUser = await User.findOne().sort({ userId: -1 });
    const nextUserId = (lastUser?.userId || 0) + 1;

    const newUser = new User({
      userId: nextUserId,
      name,
      email,
      password,
      isAdmin: isAdmin || false,
    });

    await newUser.save();
    res.status(201).json({ 
      success: true, 
      data: newUser,
      message: "User created successfully" 
    });
  } catch (error) {
    console.error("Error in Create user:", error.message);
    res.status(500).json({ 
      success: false, 
      message: "Failed to create user",
      error: error.message 
    });
  }
};

// Update a user
export const updateUsers = async (req, res) => {
  const { id } = req.params;
  const { name, email, password, isAdmin } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ 
      success: false, 
      message: "Invalid User ID format" 
    });
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { name, email, password, isAdmin },
      { new: true, runValidators: true }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    res.status(200).json({ 
      success: true, 
      data: updatedUser,
      message: "User updated successfully" 
    });
  } catch (error) {
    console.error("Error updating user:", error.message);
    res.status(500).json({ 
      success: false, 
      message: "Failed to update user",
      error: error.message 
    });
  }
};

// Delete a user
export const deleteUsers = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ 
      success: false, 
      message: "Invalid User ID format" 
    });
  }

  try {
    const deletedUser = await User.findByIdAndDelete(id);
    
    if (!deletedUser) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    res.status(200).json({ 
      success: true, 
      message: "User deleted successfully",
      deletedId: id 
    });
  } catch (error) {
    console.error("error in deleting user:", error.message);
    res.status(500).json({ 
      success: false, 
      message: "Failed to delete user",
      error: error.message 
    });
  }
};
