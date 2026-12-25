import { promises as fs } from 'fs';
import path from 'path';
import { deleteFiles } from '../delete-files';

describe('deleteFiles', () => {
  it('should never leave the given folder', async () => {
    const unlink = jest.spyOn(fs, 'unlink').mockResolvedValue();

    await deleteFiles('avatar.png', 'uploads/users');
    await deleteFiles('../../package.json', 'uploads/users');
    await deleteFiles('/etc/hosts', 'uploads/users');

    expect(unlink.mock.calls.map(([file]) => file)).toEqual(
      ['avatar.png', 'package.json', 'hosts'].map((name) =>
        path.resolve('uploads/users', name),
      ),
    );
    unlink.mockRestore();
  });
});
