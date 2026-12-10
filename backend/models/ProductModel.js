const mongoose = require('mongoose');
const CounterModel = require('./CounterModel');
const slugify = require('slugify');

const attributeSchema = new mongoose.Schema(
  {
    option: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProductOption',
      required: true,
    },
    value: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const productVariantSchema = new mongoose.Schema({
  attributes: {
    type: [attributeSchema],
    required: true,
    validate: {
      validator: function (value) {
        return value.length > 0;
      },
      message: 'At least one attribute is required',
    },
  },
  image: {
    type: String,
    trim: true,
    default: '',
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: 0,
    validate: {
      validator: function (value) {
        return value >= 0;
      },
      message: 'Stock cannot be negative',
    },
  },
  price: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function (value) {
        return value >= 0;
      },
      message: 'Price cannot be negative',
    },
  },
  discount: {
    type: Number,
    min: 0,
    validate: {
      validator: function (value) {
        return value >= 0;
      },
      message: 'Discount cannot be negative',
    },
  },
});

const productSchema = new mongoose.Schema(
  {
    productId: { type: Number, unique: true, index: true }, // Auto-incremented
    name: { type: String, trim: true, required: true },
    slug: { type: String, trim: true, unique: true }, // Auto-generated
    shortDesc: { type: String, trim: true },
    longDesc: { type: String, trim: true },
    longDescMode: {
      type: String,
      enum: ['rich', 'html'],
      default: 'rich',
    },
    productCode: { type: String, trim: true },

    rewardPoints: {
      type: Number,
      validate: {
        validator: function (value) {
          return value >= 0; // Ensure the value is greater than or equal to 0
        },
        message: 'Reward points cannot be negative',
      },
    },
    videoUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    subCategory: { type: mongoose.Schema.Types.ObjectId, ref: 'SubCategory' },
    childCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChildCategory',
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Brand',
      default: null,
    },

    flags: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Flag' }],

    metaTitle: { type: String, trim: true },
    metaDescription: { type: String, trim: true },
    metaKeywords: [{ type: String, trim: true }],
    searchTags: [{ type: String, trim: true }],

    thumbnailImage: { type: String, trim: true, required: true },
    images: [{ type: String, trim: true, required: true }],

    variants: { type: [productVariantSchema], default: [] },

    // A combo product bundles other products; its stock is always the combined
    // stock of the selected products and cannot be set manually.
    isCombo: { type: Boolean, default: false },
    comboProducts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],

    finalPrice: {
      type: Number,
      min: 0,
      required: function () {
        return this.variants.length === 0; // Make finalPrice required if no variants exist
      },
      validate: {
        validator: function (value) {
          return value >= 0; // Ensure the value is greater than or equal to 0
        },
        message: 'Price cannot be negative',
      },
    },

    finalDiscount: {
      type: Number,

      min: 0,
      validate: {
        validator: function (value) {
          return value >= 0; // Ensure the value is greater than or equal to 0
        },
        message: 'Discount cannot be negative',
      },
    },
    finalStock: {
      type: Number,
      min: 0,
      required: function () {
        return this.variants.length === 0; // Make finalPrice required if no variants exist
      },
      validate: {
        validator: function (value) {
          return value >= 0; // Ensure the value is greater than or equal to 0
        },
        message: 'Stock cannot be negative',
      },
    },
    purchasePrice: {
      type: Number,
      min: 0,
      validate: {
        validator: function (value) {
          return value >= 0; // Ensure the value is greater than or equal to 0
        },
        message: 'Purchase cannot be negative',
      },
    },

    freeShipping: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Auto-increment productId before validation
productSchema.pre('validate', async function (next) {
  if (!this.productId) {
    try {
      const counter = await CounterModel.findOneAndUpdate(
        { name: 'productId' },
        { $inc: { value: 1 } },
        { new: true, upsert: true }
      );
      this.productId = counter.value;
    } catch (err) {
      return next(err);
    }
  }

  // Generate slug when name changes
  if (this.isModified('name') || this.isNew) {
    this.slug = `${slugify(this.name, { lower: true })}-${this.productId}`;
  }

  next();
});

// Pre-save hook to calculate finalPrice, finalDiscount, and finalStock
productSchema.pre('save', async function () {
  if (this.variants.length > 0) {
    // If variants exist, set finalPrice and finalDiscount based on variants
    this.finalPrice = this.variants.reduce((sum, v) => sum + v.price, 0) / this.variants.length;
    this.finalDiscount =
      this.variants.reduce((sum, v) => sum + v.discount, 0) / this.variants.length;
    if (!this.isCombo) {
      this.finalStock = this.variants.reduce((total, v) => total + v.stock, 0);
    }
  } else {
    // If no variants, set finalPrice and finalDiscount to direct product input values
    this.finalPrice = this.finalPrice || 0; // Or set it to the product-level price if needed
    this.finalDiscount = this.finalDiscount || 0; // Or set it to the product-level discount if needed
    if (!this.isCombo) {
      this.finalStock = this.finalStock || 0; // Or set it to the product-level stock if needed
    }
  }

  // A combo product's stock is derived from the products it bundles — never
  // from user input — and every variant shares that combined stock.
  if (this.isCombo) {
    const comboIds = (this.comboProducts || []).filter((id) => mongoose.Types.ObjectId.isValid(id));
    const components = comboIds.length
      ? await ProductModel.find({ _id: { $in: comboIds } }).select('finalStock')
      : [];
    this.finalStock = components.reduce(
      (total, component) => total + (component.finalStock || 0),
      0
    );
    this.variants.forEach((variant) => {
      variant.stock = this.finalStock;
    });
  }
});

// Indexing for faster queries
productSchema.index({ name: 1, slug: 1 });
productSchema.index({ category: 1 });
productSchema.index({ name: 'text' });

const ProductModel = mongoose.model('Product', productSchema);

module.exports = ProductModel;
