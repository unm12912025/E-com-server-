const express = require('express');
const router = express.Router();
const {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart
} = require('../controllers/cartController');
const authMiddleware = require('../middleware/authMiddleware');

// All cart routes are protected
router.use(authMiddleware);

router.post('/add', addToCart);
router.get('/:userId', getCart);
router.put('/update/:cartItemId', updateCartItem);
router.delete('/remove/:cartItemId', removeFromCart);
router.delete('/clear/:userId', clearCart);

module.exports = router;
