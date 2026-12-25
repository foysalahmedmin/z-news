import mongoose from 'mongoose';
import { invalidateNamespaces } from '../../../utils/cache.utils';
import { News } from '../news.model';

jest.mock('../../../utils/cache.utils', () => ({
  invalidateNamespaces: jest.fn(),
}));

describe('News updateOne hooks', () => {
  const _id = new mongoose.Types.ObjectId();
  const updateOne = jest
    .spyOn(News.collection, 'updateOne')
    .mockResolvedValue({ modifiedCount: 1 } as never);

  beforeEach(() => {
    updateOne.mockResolvedValue({ modifiedCount: 1 } as never);
  });

  it('counts a view without touching updated_at or the cache', async () => {
    await News.updateOne({ _id }, { $inc: { 'stats.views': 1 } });

    expect(updateOne.mock.calls[0][1]).toEqual({ $inc: { 'stats.views': 1 } });
    expect(invalidateNamespaces).not.toHaveBeenCalled();
  });

  it('dates an edit and clears the cache', async () => {
    await News.updateOne({ _id }, { title: 'New title' });

    expect(updateOne.mock.calls[0][1]).toHaveProperty('$set.updated_at');
    expect(invalidateNamespaces).toHaveBeenCalledTimes(1);
  });
});
