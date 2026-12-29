import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Header,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CommunitiesService } from './communities.service.js';
import { CreateCommunityDto } from './dto/create-community.dto.js';
import { UpdateCommunityDto } from './dto/update-community.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Communities')
@Controller('communities')
export class CommunitiesController {
  constructor(private readonly communitiesService: CommunitiesService) {}

  @Get()
  @ApiOperation({ summary: 'List all communities (query ?all=true to include inactive)' })
  findAll(@Query('all') all?: string) {
    return this.communitiesService.findAll(all === 'true');
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get community detail by slug' })
  findOne(@Param('slug') slug: string, @Request() req: any) {
    return this.communitiesService.findBySlug(slug, req.user?.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] Create a new community' })
  create(@Body() dto: CreateCommunityDto, @CurrentUser() actor: AuthUser) {
    return this.communitiesService.create(dto, actor?.id);
  }

  @Patch(':slug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] Update a community' })
  update(@Param('slug') slug: string, @Body() dto: UpdateCommunityDto, @CurrentUser() actor: AuthUser) {
    return this.communitiesService.update(slug, dto, actor?.id);
  }

  @Delete(':slug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN', 'MODERATOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: '[EDITOR/ADMIN/MODERATOR] Delete a community' })
  deleteCommunity(@Param('slug') slug: string, @CurrentUser() actor: AuthUser) {
    return this.communitiesService.delete(slug, actor?.id);
  }

  @Post(':slug/join')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Join a community' })
  join(@Param('slug') slug: string, @Request() req: any) {
    return this.communitiesService.joinCommunity(req.user.id, slug);
  }

  @Delete(':slug/leave')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Leave a community' })
  leave(@Param('slug') slug: string, @Request() req: any) {
    return this.communitiesService.leaveCommunity(req.user.id, slug);
  }
}
