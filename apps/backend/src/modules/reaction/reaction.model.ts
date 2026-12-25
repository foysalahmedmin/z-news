import mongoose, { Query, Schema } from 'mongoose';
import { TReaction, TReactionDocument, TReactionModel } from './reaction.type';

const reactionSchema = new Schema<TReactionDocument>(
  {
    news: {
      type: Schema.Types.ObjectId,
      ref: 'News',
      required: function () {
        return !this.comment;
      },
    },

    comment: {
      type: Schema.Types.ObjectId,
      ref: 'Comment',
      required: function () {
        return !this.news;
      },
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: function (this: { guest?: unknown }): boolean {
        return !this.guest;
      },
    },

    guest: {
      type: String,
      required: function (this: { user?: unknown }): boolean {
        return !this.user;
      },
      // No `default: null`: the guest unique indexes filter on `guest: {$exists: true}`,
      // so a stored null would make every user reaction collide on {guest: null, news}.
    },

    type: {
      type: String,
      required: true,
      enum: ['like', 'dislike', 'insightful', 'funny', 'disagree'],
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved',
    },

    is_deleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Per-article like/dislike counts ($match on news + type).
reactionSchema.index({ news: 1, type: 1 });

// Index for News Reactions (User)
// MongoDB rejects `$exists: false` in partial indexes; `null` also matches a missing field.
reactionSchema.index(
  { user: 1, news: 1 },
  {
    unique: true,
    partialFilterExpression: {
      user: { $exists: true },
      comment: null,
    },
  },
);

// Index for News Reactions (Guest)
reactionSchema.index(
  { guest: 1, news: 1 },
  {
    unique: true,
    partialFilterExpression: {
      guest: { $exists: true },
      comment: null,
    },
  },
);

// Index for Comment Reactions (User)
reactionSchema.index(
  { user: 1, comment: 1 },
  {
    unique: true,
    partialFilterExpression: {
      user: { $exists: true },
      comment: { $exists: true },
    },
  },
);

// Index for Comment Reactions (Guest)
reactionSchema.index(
  { guest: 1, comment: 1 },
  {
    unique: true,
    partialFilterExpression: {
      guest: { $exists: true }, // Should check guest exists? Yes.
      comment: { $exists: true },
    },
  },
);

// toJSON override to remove sensitive fields from output
reactionSchema.methods.toJSON = function () {
  const comment = this.toObject();
  delete comment.is_deleted;
  return comment;
};

// Query middleware to exclude deleted categories
reactionSchema.pre(/^find/, function (this: Query<TReaction, TReaction>, next) {
  this.setQuery({
    ...this.getQuery(),
    is_deleted: { $ne: true },
  });
  next();
});

reactionSchema.pre(
  /^update/,
  function (this: Query<TReaction, TReaction>, next) {
    this.setQuery({
      ...this.getQuery(),
      is_deleted: { $ne: true },
    });
    next();
  },
);

// Aggregation pipeline
reactionSchema.pre('aggregate', function (next) {
  this.pipeline().unshift({ $match: { is_deleted: { $ne: true } } });
  next();
});

// Static methods
reactionSchema.statics.isReactionExist = async function (_id: string) {
  return await this.findById(_id);
};

// Instance methods
reactionSchema.methods.softDelete = async function () {
  this.is_deleted = true;
  return await this.save();
};

export const Reaction = mongoose.model<TReactionDocument, TReactionModel>(
  'Reaction',
  reactionSchema,
);
