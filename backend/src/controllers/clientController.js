
const Client = require("../models/Client");
const ClientCounter = require("../models/ClientCounter");
const User = require("../models/User");

// ======================================
// CREATE CLIENT
// ======================================

const createClient = async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobileNumber,
      alternateNumber,
      address,
      city,
      numberOfAdults,
      numberOfChildren,
      numberOfInfants,
      assignedAgent,
      status,
      specialRequirements,
      internalNotes,
    } = req.body;

    // Required field validation
    if (
      !fullName ||
      !email ||
      !mobileNumber ||
      numberOfAdults === undefined ||
      numberOfChildren === undefined ||
      numberOfInfants === undefined ||
      !assignedAgent
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    // Check assigned user
    const agent = await User.findById(assignedAgent);

    if (!agent) {
      return res.status(404).json({
        success: false,
        message: "Assigned agent not found",
      });
    }

    // Generate unique Client ID
    const counter = await ClientCounter.findOneAndUpdate(
      { name: "client" },
      {
        $inc: { sequence: 1 },
        $setOnInsert: { name: "client" },
      },
      {
        returnDocument: "after",
        upsert: true,
      }
    );

    const clientId = `CL-${String(counter.sequence).padStart(5, "0")}`;

    // Create client
    const client = await Client.create({
      clientId,
      fullName,
      email,
      mobileNumber,
      alternateNumber,
      address,
      city,
      numberOfAdults,
      numberOfChildren,
      numberOfInfants,
      assignedAgent,
      status,
      specialRequirements,
      internalNotes,
    });

    res.status(201).json({
      success: true,
      message: "Client created successfully",
      client,
    });
  } catch (error) {
    console.error("Create Client Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create client",
      error: error.message,
    });
  }
};

// ======================================
// GET ALL CLIENTS
// ======================================


const getClients = async (req, res) => {
  try {
    const {
      search,
      status,
      assignedAgent,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {
      isDeleted: false,
    };

    // Search
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { mobileNumber: { $regex: search, $options: "i" } },
        { clientId: { $regex: search, $options: "i" } },
      ];
    }

    // Status Filter
    if (status) {
      filter.status = status;
    }

    // Assigned Agent Filter
    if (assignedAgent) {
      filter.assignedAgent = assignedAgent;
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const perPage = Math.min(100, Math.max(1, Number(limit) || 10));

    // Filtered Total
    const total = await Client.countDocuments(filter);

    // Fetch Current Page
    const clients = await Client.find(filter)
      .populate("assignedAgent", "name email")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * perPage)
      .limit(perPage);

    // Overall Dashboard Statistics
    const activeFilter = { isDeleted: false };

    const [
      totalClients,
      newEnquiries,
      interested,
      confirmed,
    ] = await Promise.all([
      Client.countDocuments(activeFilter),
      Client.countDocuments({
        ...activeFilter,
        status: "NEW_ENQUIRY",
      }),
      Client.countDocuments({
        ...activeFilter,
        status: "INTERESTED",
      }),
      Client.countDocuments({
        ...activeFilter,
        status: "CONFIRMED",
      }),
    ]);

    res.status(200).json({
      success: true,
      total,
      currentPage,
      totalPages: Math.ceil(total / perPage),
      clients,
      stats: {
        totalClients,
        newEnquiries,
        interested,
        confirmed,
      },
    });
  } catch (error) {
    console.error("Get Clients Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch clients",
    });
  }
};


// ======================================
// GET SINGLE CLIENT
// ======================================

const getClientById = async (req, res) => {
  try {
    const client = await Client.findOne({
      _id: req.params.id,
      isDeleted: false,
    }).populate("assignedAgent", "name email");

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found",
      });
    }

    res.status(200).json({
      success: true,
      client,
    });
  } catch (error) {
    console.error("Get Client Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch client",
    });
  }
};

// ======================================
// UPDATE CLIENT
// ======================================

const updateClient = async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobileNumber,
      alternateNumber,
      address,
      city,
      numberOfAdults,
      numberOfChildren,
      numberOfInfants,
      assignedAgent,
      status,
      specialRequirements,
      internalNotes,
    } = req.body;

    // Check client exists
    const client = await Client.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found",
      });
    }

    // Validate assigned agent if provided
    if (assignedAgent) {
      const agent = await User.findById(assignedAgent);

      if (!agent) {
        return res.status(404).json({
          success: false,
          message: "Assigned agent not found",
        });
      }
    }

    // Update only allowed fields
    const updates = {
      fullName,
      email,
      mobileNumber,
      alternateNumber,
      address,
      city,
      numberOfAdults,
      numberOfChildren,
      numberOfInfants,
      assignedAgent,
      status,
      specialRequirements,
      internalNotes,
    };

    Object.keys(updates).forEach((key) => {
      if (updates[key] !== undefined) {
        client[key] = updates[key];
      }
    });

    await client.save();

    res.status(200).json({
      success: true,
      message: "Client updated successfully",
      client,
    });
  } catch (error) {
    console.error("Update Client Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update client",
      error: error.message,
    });
  }
};

// ======================================
// DELETE CLIENT (SOFT DELETE)
// ======================================

const deleteClient = async (req, res) => {
  try {
    const client = await Client.findOne({
      _id: req.params.id,
      isDeleted: false,
    });

    if (!client) {
      return res.status(404).json({
        success: false,
        message: "Client not found",
      });
    }

    client.isDeleted = true;
    await client.save();

    res.status(200).json({
      success: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    console.error("Delete Client Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete client",
      error: error.message,
    });
  }
};

// ======================================
// EXPORT CONTROLLERS
// ======================================

module.exports = {
  createClient,
  getClients,
  getClientById,
  updateClient,
  deleteClient,
};
