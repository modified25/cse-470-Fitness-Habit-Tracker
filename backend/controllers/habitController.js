const Habit = require('../models/Habit');

exports.getHabits = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id });
    res.json(habits); // Even if empty, it's okay
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
exports.addHabit = async (req, res) => {
  try {
    //console.log("Decoded User:", req.user);
    //onsole.log("Request Body:", req.body);

    const { title, frequency, timesPerFrequency, daysOfWeek } = req.body;

    const habit = new Habit({
      userId: req.user.id,
      title,
      frequency,
      timesPerFrequency,
      daysOfWeek: frequency === 'weekly' ? daysOfWeek : [],
    });

    await habit.save();
    //console.log("Saved Habit:", habit);

    res.status(201).json(habit);
  } catch (error) {
    console.error("Error in addHabit:", error);
    res.status(500).json({ message: error.message });
  }
};


// PATCH /api/habits/:id
exports.updateHabit = async (req, res) => {
  try {
    const { title, frequency, timesPerFrequency, daysOfWeek } = req.body;

    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      {
        title,
        frequency,
        timesPerFrequency,
        daysOfWeek: frequency === 'weekly' ? daysOfWeek : [],
      },
      { new: true }
    );

    if (!habit) return res.status(404).json({ message: 'Habit not found' });

    res.json(habit);
  } catch (error) {
    console.error('Update habit error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


exports.deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);

    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    // Optional: check if the user owns the habit
    if (habit.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to delete this habit' });
    }

    await Habit.deleteOne({ _id: habit._id });

    res.status(200).json({ message: 'Habit deleted successfully' });
  } catch (err) {
    console.error('Error deleting habit:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

