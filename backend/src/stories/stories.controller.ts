import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  Optional,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { StoriesService } from './stories.service.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { ModerationService } from '../moderation/moderation.service.js';
import { CreateStoryDto } from './dto/create-story.dto.js';
import { UpdateStoryDto } from './dto/update-story.dto.js';
import { ReviewStoryDto } from './dto/review-story.dto.js';

@ApiTags('Stories')
@Controller('stories')
export class StoriesController {
  constructor(
    private readonly storiesService: StoriesService,
    private readonly uploadsService: UploadsService,
    private readonly moderationService: ModerationService,
  ) {}

  // ─── Public endpoints ───────────────────────────────────────────────────

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'List published stories (non-APPROVED statuses require editorial role)' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by status (default: APPROVED)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiQuery({ name: 'category', required: false, description: 'Category filter' })
  @ApiQuery({ name: 'authorId', required: false, description: 'Filter by authorId' })
  @ApiQuery({ name: 'submissionType', required: false, description: 'Filter by submissionType (STORY, PAINTING, VIDEO)' })
  @ApiQuery({ name: 'type', required: false, description: 'Alias for submissionType' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort by (newest, oldest, featured, title_asc)' })
  async findAll(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('authorId') authorId?: string,
    @Query('featured') featured?: string,
    @Query('submissionType') submissionType?: string,
    @Query('type') type?: string,
    @Query('sortBy') sortBy?: string,
    @CurrentUser() user?: AuthUser,
  ) {
    const pageNum = page ? parseInt(page, 10) : undefined;
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const targetType = submissionType || type;
    return this.storiesService.findAll(status, pageNum, limitNum, search, category, authorId, featured, targetType, sortBy, user?.role);
  }

  @Get('published')
  @ApiOperation({ summary: 'List published stories (publicly accessible alias)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiQuery({ name: 'category', required: false, description: 'Category filter' })
  @ApiQuery({ name: 'authorId', required: false, description: 'Filter by authorId' })
  @ApiQuery({ name: 'submissionType', required: false, description: 'Filter by submissionType (STORY, PAINTING, VIDEO)' })
  @ApiQuery({ name: 'type', required: false, description: 'Alias for submissionType' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort by (newest, oldest, featured, title_asc)' })
  async findPublished(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('authorId') authorId?: string,
    @Query('featured') featured?: string,
    @Query('submissionType') submissionType?: string,
    @Query('type') type?: string,
    @Query('sortBy') sortBy?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : undefined;
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const targetType = submissionType || type;
    return this.storiesService.findAll('APPROVED', pageNum, limitNum, search, category, authorId, featured, targetType, sortBy);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get a single story by id or slug' })
  async findOne(@Param('id') id: string, @CurrentUser() user?: AuthUser) {
    return this.storiesService.findOne(id, user?.id, user?.role);
  }

  // ─── Author endpoints (require JWT) ──────────────────────────────────────

  @Get('my/stories')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get all stories by the current author' })
  async getMyStories(@CurrentUser() user: AuthUser) {
    return this.storiesService.getAuthorStories(user.id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a new story draft' })
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateStoryDto) {
    return this.storiesService.create(user.id, dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Update story (author for DRAFT/REJECTED/PENDING, or editor/admin for any status)' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateStoryDto,
  ) {
    return this.storiesService.update(id, user.id, dto, user.role);
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Submit story for editorial review' })
  async submitForReview(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.storiesService.submitForReview(id, user.id);
  }

  @Post(':id/cover')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Upload cover image for a story' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadCover(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const url = await this.uploadsService.uploadFile(file, 'covers', id);
    return this.storiesService.uploadCover(id, user.id, url);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Delete a story (author or editor)' })
  async delete(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.storiesService.delete(id, user.id, user.role);
  }

  @Post(':id/dispute-response')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Submit author clarification/response to an active dispute' })
  async submitDisputeResponse(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: { response: string },
  ) {
    return this.moderationService.submitAuthorDisputeResponse(user.id, id, dto.response);
  }

  // ─── Editorial endpoints ──────────────────────────────────────────────────

  @Get('queue/pending')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: '[Editor] Get the pending review queue' })
  async getPendingQueue(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : undefined;
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    return this.storiesService.getPendingQueue(pageNum, limitNum, search);
  }

  @Post(':id/review')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: '[Editor] Approve or reject a story' })
  async reviewStory(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ReviewStoryDto,
  ) {
    return this.storiesService.reviewStory(id, user.id, dto);
  }

  @Patch(':id/toggle-featured')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: '[Editor/Admin] Toggle story featured status' })
  async toggleFeatured(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.storiesService.toggleFeatured(id, user?.id);
  }

  @Patch(':id/toggle-comments')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN', 'MODERATOR')
  @ApiOperation({ summary: '[Editor/Admin/Moderator] Toggle comments enabled/disabled for a story' })
  async toggleComments(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.storiesService.toggleComments(id, user.id);
  }
}
