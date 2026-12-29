import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { MediaService } from './media.service.js';
import { CreateMediaDto } from './dto/create-media.dto.js';
import { UpdateMediaDto } from './dto/update-media.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Editorial Media')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('EDITOR', 'ADMIN')
@Controller('editorial/media')
export class EditorialMediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  @ApiOperation({ summary: 'List all media videos for editorial team with pagination, category filter & search' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'category', required: false, description: 'interviews | discussions | cultural | recordings' })
  findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 9;
    return this.mediaService.findAllEditorialPaginated(pageNum, limitNum, search, category);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new media video entry' })
  create(@Body() dto: CreateMediaDto, @CurrentUser() actor: AuthUser) {
    return this.mediaService.create(dto, actor?.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing media video entry' })
  update(@Param('id') id: string, @Body() dto: UpdateMediaDto, @CurrentUser() actor: AuthUser) {
    return this.mediaService.update(id, dto, actor?.id);
  }

  @Patch(':id/toggle-publish')
  @ApiOperation({ summary: 'Toggle published status of a media video' })
  togglePublish(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.mediaService.togglePublish(id, actor?.id);
  }

  @Patch(':id/toggle-featured')
  @ApiOperation({ summary: 'Toggle featured status on homepage for a media video' })
  toggleFeatured(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.mediaService.toggleFeatured(id, actor?.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a media video entry' })
  remove(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.mediaService.remove(id, actor?.id);
  }
}
