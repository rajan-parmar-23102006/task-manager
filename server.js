const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3000;

// ⚠️ IMPORTANT: Replace this with your MongoDB connection string
// For local MongoDB: 'mongodb://localhost:27017/taskmanager'
// For MongoDB Atlas: 'mongodb+srv://username:password@cluster.xxxxx.mongodb.net/taskmanager'
const MONGODB_URI = 'mongodb://localhost:27017/taskmanager';

// --- Middleware ---
app.use(cors()); // Enable CORS for all routes
app.use(bodyParser.json()); // Parse JSON request bodies
app.use(express.static('.')); // Serve static files

// --- Connect to MongoDB ---
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB successfully!'))
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    console.error('Make sure MongoDB is running!');
  });

// --- Define Task Schema (Structure of each task) ---
const taskSchema = new mongoose.Schema({
  id: { 
    type: String, 
    required: true, 
    unique: true 
  },
  title: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String, 
    default: '' 
  },
  priority: { 
    type: String, 
    default: 'Medium',
    enum: ['Low', 'Medium', 'High']
  },
  deadline: { 
    type: String, 
    default: null 
  },
  tags: { 
    type: [String], 
    default: [] 
  },
  completed: { 
    type: Boolean, 
    default: false 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// --- Create Task Model (Represents 'tasks' collection in MongoDB) ---
const Task = mongoose.model('Task', taskSchema);

// --- API ENDPOINTS ---

/**
 * GET /api/tasks
 * Fetch all tasks from MongoDB
 */
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await Task.find(); // Get all tasks from database
    res.status(200).json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ 
      message: 'Error fetching tasks', 
      error: error.message 
    });
  }
});

/**
 * POST /api/tasks
 * Create a new task in MongoDB
 */
app.post('/api/tasks', async (req, res) => {
  try {
    // Validate required field
    if (!req.body.title || req.body.title.trim() === '') {
      return res.status(400).json({ 
        message: 'Title is required' 
      });
    }

    // Create new task object
    const newTask = new Task({
      id: uuidv4(), // Generate unique ID
      title: req.body.title,
      description: req.body.description || '',
      priority: req.body.priority || 'Medium',
      deadline: req.body.deadline || null,
      tags: req.body.tags || [],
      completed: false,
      createdAt: new Date()
    });

    // Save to MongoDB
    await newTask.save();
    
    res.status(201).json(newTask);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ 
      message: 'Error creating task', 
      error: error.message 
    });
  }
});

/**
 * PUT /api/tasks/:id
 * Update an existing task in MongoDB
 */
app.put('/api/tasks/:id', async (req, res) => {
  try {
    const taskId = req.params.id;
    
    // Find task by custom 'id' field (not MongoDB's _id)
    const task = await Task.findOne({ id: taskId });

    if (!task) {
      return res.status(404).json({ 
        message: 'Task not found' 
      });
    }

    // Update fields if provided
    if (req.body.title !== undefined) {
      if (req.body.title.trim() === '') {
        return res.status(400).json({ 
          message: 'Title cannot be empty' 
        });
      }
      task.title = req.body.title;
    }
    
    if (req.body.description !== undefined) {
      task.description = req.body.description;
    }
    
    if (req.body.priority !== undefined) {
      task.priority = req.body.priority;
    }
    
    if (req.body.deadline !== undefined) {
      task.deadline = req.body.deadline;
    }
    
    if (req.body.tags !== undefined) {
      task.tags = req.body.tags;
    }
    
    if (req.body.completed !== undefined) {
      task.completed = req.body.completed;
    }

    // Save updated task to MongoDB
    await task.save();
    
    res.status(200).json(task);
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ 
      message: 'Error updating task', 
      error: error.message 
    });
  }
});

/**
 * DELETE /api/tasks/:id
 * Delete a task from MongoDB
 */
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const taskId = req.params.id;
    
    // Delete task by custom 'id' field
    const result = await Task.deleteOne({ id: taskId });

    if (result.deletedCount === 0) {
      return res.status(404).json({ 
        message: 'Task not found' 
      });
    }

    res.status(204).send(); // Success, no content
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ 
      message: 'Error deleting task', 
      error: error.message 
    });
  }
});

// --- Start Server ---
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 API available at http://localhost:${PORT}/api/tasks`);
});
