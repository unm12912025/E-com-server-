const Cart = require('../models/Cart');
const Product = require('../models/Product');

// @desc    Add item to cart
// @route   POST /api/cart/add
// @access  Private
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const userId = req.userId;

    // Validation
    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide productId'
      });
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Check if product is in stock
    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock available'
      });
    }

    // Check if item already exists in cart
    let cartItem = await Cart.findOne({ userId, productId });

    if (cartItem) {
      // Update quantity if item exists
      cartItem.quantity += quantity;
      await cartItem.save();
    } else {
      // Create new cart item
      cartItem = await Cart.create({
        userId,
        productId,
        quantity
      });
    }

    // Populate product details
    cartItem = await Cart.findById(cartItem._id).populate('productId');

    res.status(200).json({
      success: true,
      message: 'Item added to cart successfully',
      data: {
        cartItem
      }
    });
  } catch (error) {
    console.error('Add to cart error:', error);

    // Handle invalid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    // Handle duplicate key error (unique constraint)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Item already in cart. Use update quantity instead.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while adding to cart'
    });
  }
};

// @desc    Get user's cart
// @route   GET /api/cart/:userId
// @access  Private
const getCart = async (req, res) => {
  try {
    const { userId } = req.params;

    // Ensure user can only access their own cart
    if (userId !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own cart.'
      });
    }

    const cartItems = await Cart.find({ userId }).populate('productId');

    // Calculate total price
    let totalPrice = 0;
    cartItems.forEach(item => {
      if (item.productId) {
        totalPrice += item.productId.price * item.quantity;
      }
    });

    res.status(200).json({
      success: true,
      count: cartItems.length,
      data: {
        cartItems,
        totalPrice: parseFloat(totalPrice.toFixed(2))
      }
    });
  } catch (error) {
    console.error('Get cart error:', error);

    // Handle invalid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while fetching cart'
    });
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/update/:cartItemId
// @access  Private
const updateCartItem = async (req, res) => {
  try {
    const { cartItemId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be at least 1'
      });
    }

    const cartItem = await Cart.findById(cartItemId);

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    // Ensure user can only update their own cart
    if (cartItem.userId.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only update your own cart items.'
      });
    }

    // Check product stock
    const product = await Product.findById(cartItem.productId);
    if (product && product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock available'
      });
    }

    cartItem.quantity = quantity;
    await cartItem.save();

    // Populate product details
    const updatedCartItem = await Cart.findById(cartItemId).populate('productId');

    res.status(200).json({
      success: true,
      message: 'Cart item updated successfully',
      data: {
        cartItem: updatedCartItem
      }
    });
  } catch (error) {
    console.error('Update cart item error:', error);

    // Handle invalid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid cart item ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while updating cart item'
    });
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/remove/:cartItemId
// @access  Private
const removeFromCart = async (req, res) => {
  try {
    const { cartItemId } = req.params;

    const cartItem = await Cart.findById(cartItemId);

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    // Ensure user can only remove their own cart items
    if (cartItem.userId.toString() !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only remove your own cart items.'
      });
    }

    await Cart.findByIdAndDelete(cartItemId);

    res.status(200).json({
      success: true,
      message: 'Item removed from cart successfully'
    });
  } catch (error) {
    console.error('Remove from cart error:', error);

    // Handle invalid ObjectId
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid cart item ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while removing from cart'
    });
  }
};

// @desc    Clear user's cart
// @route   DELETE /api/cart/clear/:userId
// @access  Private
const clearCart = async (req, res) => {
  try {
    const { userId } = req.params;

    // Ensure user can only clear their own cart
    if (userId !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only clear your own cart.'
      });
    }

    await Cart.deleteMany({ userId });

    res.status(200).json({
      success: true,
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while clearing cart'
    });
  }
};

module.exports = {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart
};
