import { Types } from 'mongoose';
import { Comment } from '../comment.model';
import * as CommentRepository from '../comment.repository';

describe('CommentRepository.deleteById', () => {
  it('reaches a comment that is already in the recycle bin', async () => {
    const id = new Types.ObjectId();
    const findOneAndDelete = jest
      .spyOn(Comment.collection, 'findOneAndDelete')
      .mockResolvedValue(null as never);

    await CommentRepository.deleteById(id.toString());

    expect(findOneAndDelete.mock.calls[0][0]).toEqual({ _id: id });
  });
});
