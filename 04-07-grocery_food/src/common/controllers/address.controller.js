import { Address } from "../models/index.js";

// ─── Add Address ──────────────────────────────────────────────────────────────
export const addAddress = async (req, res) => {
  try {
    const {
      label,
      receiverName,
      receiverPhone,
      line1,
      line2,
      landmark,
      city,
      state,
      pincode,
      lat,
      lng,
      isDefault,
    } = req.body;
    if (!line1 || !city || !state || !pincode) {
      return res.status(400).json({
        success: false,
        message: "line1, city, state, and pincode are required.",
      });
    }

    // If setting as default, unset all others
    if (isDefault) {
      await Address.update(
        { isDefault: false },
        { where: { userId: req.user.id } },
      );
    }

    const address = await Address.create({
      userId: req.user.id,
      label,
      receiverName,
      receiverPhone,
      line1,
      line2,
      landmark,
      city,
      state,
      pincode,
      lat,
      lng,
      isDefault: isDefault || false,
    });

    return res
      .status(201)
      .json({ success: true, message: "Address added.", address });
  } catch (err) {
    console.error("[addAddress]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to add address.",
      error: err.message,
    });
  }
};

// ─── Get All Addresses ────────────────────────────────────────────────────────
export const getAddresses = async (req, res) => {
  try {
    const addresses = await Address.findAll({
      where: { userId: req.user.id },
      order: [
        ["isDefault", "DESC"],
        ["createdAt", "DESC"],
      ],
    });
    return res.status(200).json({ success: true, addresses });
  } catch (err) {
    console.error("[getAddresses]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch addresses.",
      error: err.message,
    });
  }
};

// ─── Update Address ───────────────────────────────────────────────────────────
export const updateAddress = async (req, res) => {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Address not found." });

    const { isDefault } = req.body;
    if (isDefault) {
      await Address.update(
        { isDefault: false },
        { where: { userId: req.user.id } },
      );
    }

    const allowed = [
      "label",
      "receiverName",
      "receiverPhone",
      "line1",
      "line2",
      "landmark",
      "city",
      "state",
      "pincode",
      "lat",
      "lng",
      "isDefault",
    ];
    const updates = {};
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    });

    await address.update(updates);
    return res
      .status(200)
      .json({ success: true, message: "Address updated.", address });
  } catch (err) {
    console.error("[updateAddress]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Delete Address ───────────────────────────────────────────────────────────
export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Address not found." });
    await address.destroy();
    return res.status(200).json({ success: true, message: "Address deleted." });
  } catch (err) {
    console.error("[deleteAddress]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};

// ─── Set Default Address ──────────────────────────────────────────────────────
export const setDefaultAddress = async (req, res) => {
  try {
    const address = await Address.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!address)
      return res
        .status(404)
        .json({ success: false, message: "Address not found." });

    await Address.update(
      { isDefault: false },
      { where: { userId: req.user.id } },
    );
    await address.update({ isDefault: true });

    return res
      .status(200)
      .json({ success: true, message: "Default address set.", address });
  } catch (err) {
    console.error("[setDefaultAddress]", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed.", error: err.message });
  }
};
