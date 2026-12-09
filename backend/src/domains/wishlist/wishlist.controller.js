import { User } from '../auth/auth.model.js';
import { Product } from '../products/products.model.js';
import { NotFoundError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    'wishlist',
    'title images price salePrice saleEndsAt brand ratingsAverage totalStock',
  );
  ApiResponse.success(res, { wishlist: user.wishlist });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const user = await User.findById(req.user._id);

  const index = user.wishlist.indexOf(productId);
  let action;

  if (index > -1) {
    user.wishlist.splice(index, 1);
    action = 'removed';
  } else {
    const exists = await Product.exists({ _id: productId, isActive: true });
    if (!exists) throw new NotFoundError('Product not found');
    user.wishlist.push(productId);
    action = 'added';
  }

  await user.save();
  ApiResponse.success(res, { wishlist: user.wishlist, action }, `Product ${action} from wishlist`);
});
