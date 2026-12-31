import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UploadsService } from './uploads.service.js';

@ApiTags('Uploads')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('image')
  @UseGuards(OptionalJwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Upload an inline image for use in rich-text story or community post content' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadInlineImage(@UploadedFile() file: Express.Multer.File) {
    const url = await this.uploadsService.uploadFile(
      file,
      'inline-images',
      `post-${Date.now()}`,
    );
    return { url };
  }

  @Post('student-id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Upload a student ID card to private storage (Public)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadStudentId(@UploadedFile() file: Express.Multer.File) {
    return { url: await this.uploadsService.uploadStudentId(file) };
  }

  @Get('student-id/:fileName')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'View a student ID card (Editor/Admin only)' })
  async viewStudentId(@Param('fileName') fileName: string, @Req() req: Request, @Res() res: Response) {
    const found =
      /^[\w-]+\.[a-z]+$/i.test(fileName) &&
      (await this.uploadsService.streamPrivateFile(`/uploads/student-ids/${fileName}`, req, res));
    if (!found) throw new NotFoundException('Student ID card not found.');
  }

  @Post('pdf')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a PDF for a magazine edition (Editor/Admin only)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadPdf(@UploadedFile() file: Express.Multer.File) {
    const url = await this.uploadsService.uploadPdf(file, `edition`);
    return { url };
  }

  @Post('edition-cover')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a magazine edition cover image into uploads/covers folder' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadEditionCover(@UploadedFile() file: Express.Multer.File) {
    const url = await this.uploadsService.uploadFile(
      file,
      'covers',
      `edition-cover-${Date.now()}`,
    );
    return { url };
  }

  @Post('book-cover')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a book cover image into uploads/books folder' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadBookCover(@UploadedFile() file: Express.Multer.File) {
    const url = await this.uploadsService.uploadFile(
      file,
      'books',
      `book-${Date.now()}`,
    );
    return { url };
  }

  @Post('review-image')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload a reviewer photo into uploads/reviews folder' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadReviewImage(@UploadedFile() file: Express.Multer.File) {
    const url = await this.uploadsService.uploadFile(
      file,
      'reviews',
      `review-${Date.now()}`,
    );
    return { url };
  }
}
