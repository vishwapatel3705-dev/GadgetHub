const Gadget = require("../models/Gadget");

const fallbackGadgets = [
  {
    name: "Nebula Buds Pro",
    brand: "Auralite",
    category: "Audio",
    price: 129,
    rating: 4.7,
    stock: 32,
    image: "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?auto=format&fit=crop&w=900&q=80",
    description: "Compact wireless earbuds with adaptive noise control and a pocket-friendly charging case.",
    specs: ["32h battery", "ANC", "IPX5"],
  },
  {
    name: "PulseFit X2",
    brand: "StrideLab",
    category: "Wearables",
    price: 189,
    rating: 4.5,
    stock: 18,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80",
    description: "A sharp fitness watch for workouts, sleep tracking, calls, and quick health snapshots.",
    specs: ["AMOLED", "GPS", "7-day battery"],
  },
  {
    name: "Orbit Mini Drone",
    brand: "SkyNest",
    category: "Drones",
    price: 299,
    rating: 4.8,
    stock: 11,
    image: "https://images.unsplash.com/photo-1508444845599-5c89863b1c44?auto=format&fit=crop&w=900&q=80",
    description: "A foldable camera drone with smooth stabilization and beginner-safe flight modes.",
    specs: ["4K camera", "3-axis gimbal", "Return home"],
  },
  {
    name: "VoltPad 20K",
    brand: "ChargeWorks",
    category: "Accessories",
    price: 79,
    rating: 4.3,
    stock: 45,
    image: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=900&q=80",
    description: "Slim high-capacity power bank with fast USB-C charging for phones, tablets, and handhelds.",
    specs: ["20,000 mAh", "65W USB-C", "OLED meter"],
  },
];

exports.seedGadgets = async () => {
  const count = await Gadget.countDocuments();
  if (count === 0) {
    await Gadget.insertMany(fallbackGadgets);
  }
};

exports.getAllGadgets = async (req, res) => {
  const { search = "", category = "All" } = req.query;
  const filters = {};

  if (search) {
    filters.$or = [
      { name: { $regex: search, $options: "i" } },
      { brand: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  if (category !== "All") {
    filters.category = category;
  }

  const gadgets = await Gadget.find(filters).sort({ createdAt: -1 }).populate("author", "username");
  res.json({ gadgets });
};

exports.getMyGadgets = async (req, res) => {
  const gadgets = await Gadget.find({ author: req.user.id }).sort({ createdAt: -1 });
  res.json({ gadgets });
};

exports.createGadget = async (req, res) => {
  const { name, brand, category, price, rating, image, description, specs, stock } = req.body;

  const gadget = await Gadget.create({
    name,
    brand,
    category,
    price,
    rating,
    image,
    description,
    specs: Array.isArray(specs)
      ? specs
      : String(specs || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
    stock,
    author: req.user.id,
  });

  res.status(201).json({ gadget });
};

exports.deleteGadget = async (req, res) => {
  const gadget = await Gadget.findById(req.params.id);

  if (!gadget) {
    return res.status(404).json({ message: "Gadget not found" });
  }

  const ownsGadget = gadget.author && gadget.author.toString() === req.user.id;
  if (!ownsGadget && req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  await gadget.deleteOne();
  res.json({ message: "Gadget removed" });
};
