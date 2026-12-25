import httpStatus from 'http-status';
import catchAsync from '../../utils/catch-async';
import sendResponse from '../../utils/send-response';
import { ContactService } from './contact.service';

const submitContact = catchAsync(async (req, res) => {
  await ContactService.submitContact(req.body);

  sendResponse(res, {
    status: httpStatus.OK,
    success: true,
    message: 'Message sent successfully',
    data: null,
  });
});

export const ContactController = {
  submitContact,
};
