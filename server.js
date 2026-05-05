const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

mongoose.connect("mongodb://127.0.0.1:27017/wastewise")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

const User = mongoose.model("User", {
  name: String,
  email: String,
  password: String,
  role: String
});

const Pickup = mongoose.model("Pickup", {
  name: String,
  address: String,
  area: String,
  wasteType: String,
  date: String,
  weight: Number,
  price: Number,
  paymentMethod: String,
  paymentStatus: { type: String, default: "Pending" }
});

const Schedule = mongoose.model("Schedule", {
  area: String,
  truck: String,
  date: String,
  time: String
});

const DriverLocation = mongoose.model("DriverLocation", {
  truck: String,
  lat: Number,
  lng: Number,
  timestamp: { type: Date, default: Date.now }
});

app.post("/register", async (req, res) => {
  const { name, email, password, role } = req.body;

  if (role === "admin") {
    return res.json({ message: "Admin registration not allowed" });
  }

  const user = new User({ name, email, password, role });
  await user.save();

  res.json({ message: "User saved" });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email, password });

  if (user) {
    res.json({
      success: true,
      message: "Login success",
      role: user.role,
      name: user.name
    });
  } else {
    res.json({ success: false, message: "Wrong details" });
  }
});

// --- New API Endpoints ---

app.post("/api/pickup", async (req, res) => {
  try {
    const pickup = new Pickup(req.body);
    await pickup.save();
    res.json({ success: true, message: "Pickup request saved" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/pickups", async (req, res) => {
  try {
    const pickups = await Pickup.find().sort({ _id: -1 }).limit(10);
    res.json(pickups);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/pickup/latest", async (req, res) => {
  try {
    const pickup = await Pickup.findOne().sort({ _id: -1 });
    res.json(pickup || {});
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/pickup/area/:area", async (req, res) => {
  try {
    const pickup = await Pickup.findOne({ area: req.params.area }).sort({ _id: -1 });
    res.json(pickup || {});
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post("/api/schedule", async (req, res) => {
  try {
    const { area, truck, date, time } = req.body;
    await Schedule.findOneAndUpdate(
      { area },
      { truck, date, time },
      { upsert: true, new: true }
    );
    res.json({ success: true, message: "Schedule updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/schedule/:area", async (req, res) => {
  try {
    const schedule = await Schedule.findOne({ area: req.params.area });
    res.json(schedule);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/schedules", async (req, res) => {
  try {
    const schedules = await Schedule.find();
    res.json(schedules);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete("/api/schedule/:area", async (req, res) => {
  try {
    await Schedule.findOneAndDelete({ area: req.params.area });
    res.json({ success: true, message: "Schedule cleared" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// --- Driver Tracking Endpoints ---

app.post("/api/driver/location", async (req, res) => {
  try {
    const { truck, lat, lng } = req.body;
    await DriverLocation.findOneAndUpdate(
      { truck },
      { lat, lng, timestamp: new Date() },
      { upsert: true, new: true }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/api/driver/location/:truck", async (req, res) => {
  try {
    const location = await DriverLocation.findOne({ truck: req.params.truck });
    res.json(location || {});
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "register.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});