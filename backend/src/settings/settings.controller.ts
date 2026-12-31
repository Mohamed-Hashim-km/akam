import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  Header,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthUser } from '../auth/decorators/current-user.decorator.js';
import { SettingsService } from './settings.service.js';
import { UpdateEditorsNoteDto } from './dto/update-editors-note.dto.js';
import { UpdateSubscriptionSettingsDto } from './dto/update-subscription-settings.dto.js';
import { CreateStudentApplicationDto, GrantStudentPassDto } from './dto/create-student-application.dto.js';
import { UpdateStudentStatusDto } from './dto/update-student-status.dto.js';

@ApiTags('Settings')
@Controller()
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('settings/subscription')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get global subscription paywall enabled status (Public)' })
  async getSubscriptionSettings() {
    return this.settingsService.getSubscriptionSettings();
  }

  @Patch('editorial/settings/subscription')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: '[Editor] Update global subscription paywall enabled status and/or price in INR' })
  async updateSubscriptionSettings(
    @Body() dto: UpdateSubscriptionSettingsDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.settingsService.updateSubscriptionSettings(
      { enabled: dto.enabled, priceInr: dto.priceInr },
      actor?.id,
    );
  }

  @Get('settings/editors-note')
  @ApiOperation({ summary: 'Get current Editor Note (Public)' })
  async getEditorsNote() {
    return this.settingsService.getEditorsNote();
  }

  @Patch('editorial/settings/editors-note')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: '[Editor] Update Editor Note content and image' })
  async updateEditorsNote(@Body() dto: UpdateEditorsNoteDto, @CurrentUser() actor: AuthUser) {
    return this.settingsService.updateEditorsNote(dto, actor?.id);
  }

  // ─── Student Verification Endpoints ──────────────────────────────────────────

  @Post('student-verifications')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit student ID card verification application (Public)' })
  async submitStudentApplication(@Body() dto: CreateStudentApplicationDto) {
    return this.settingsService.submitStudentApplication(dto);
  }

  @Get('student-verifications/status/:identifier')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Check student verification status by referenceId or email (Public)' })
  async getStudentApplicationStatus(
    @Param('identifier') identifier: string,
    @CurrentUser() user?: AuthUser | null,
  ) {
    const record = await this.settingsService.getStudentApplicationStatus(identifier);
    if (!record) {
      return { status: 'NONE' };
    }
    const isOwner =
      Boolean(user?.email && record.email) &&
      user!.email.trim().toLowerCase() === record.email.trim().toLowerCase();
    const isEditor = ['EDITOR', 'ADMIN'].includes((user?.role ?? '').toUpperCase());
    if (isOwner || isEditor) {
      return record;
    }
    // Anyone can call this with someone else's email, so never include personal details here
    return { status: record.status, endDate: record.endDate };
  }

  @Get('editorial/student-verifications')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: 'List all student verification applications for editorial review with pagination and filtering' })
  async getStudentApplications(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.settingsService.getStudentApplicationsPaginated({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 9,
      status,
      search,
    });
  }

  @Post('editorial/student-verifications/grant')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: 'Directly grant an approved student scholar pass (Editorial)' })
  async grantStudentPassDirectly(
    @Body() dto: GrantStudentPassDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.settingsService.grantStudentPassDirectly(dto, dto.reviewedBy, actor?.id);
  }

  @Patch('editorial/student-verifications/:id/status')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: 'Approve or reject a student verification application' })
  async updateStudentApplicationStatus(
    @Param('id') id: string,
    @Body() dto: UpdateStudentStatusDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.settingsService.updateStudentApplicationStatus(
      id,
      dto.status,
      dto.reviewNotes,
      dto.reviewedBy,
      dto.endDate,
      actor?.id,
    );
  }

  @Delete('editorial/student-verifications/:id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('EDITOR', 'ADMIN')
  @ApiOperation({ summary: 'Delete a student application record' })
  async deleteStudentApplication(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.settingsService.deleteStudentApplication(id, actor?.id);
  }
}

