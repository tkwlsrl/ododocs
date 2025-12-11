import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FileSystemService } from '../../../../server/src/modules/filesystem/fileSystemService';
import { FileSystemRepository } from '../../../../server/src/modules/filesystem/fileSystemRepository';
import { RevisionRepository } from '../../../../server/src/modules/filesystem/revisionRepository';
import { ShareLinkRepository } from '../../../../server/src/modules/filesystem/shareLinkRepository';
import { StorageService } from '../../../../server/src/modules/storage/storageService';
import { WorkspaceAccessService } from '../../../../server/src/modules/workspaces/workspaceAccess';
import { FileSystemEntry } from '@prisma/client';

// Mock dependencies
vi.mock('../../../../server/src/modules/filesystem/fileSystemRepository');
vi.mock('../../../../server/src/modules/filesystem/revisionRepository');
vi.mock('../../../../server/src/modules/filesystem/shareLinkRepository');
vi.mock('../../../../server/src/modules/storage/storageService');
vi.mock('../../../../server/src/modules/workspaces/workspaceAccess');

describe('FileSystemService', () => {
  let fileSystemService: FileSystemService;
  let fileSystemRepo: FileSystemRepository;
  let revisionRepo: RevisionRepository;
  let shareLinkRepo: ShareLinkRepository;
  let storageService: StorageService;
  let workspaceAccess: WorkspaceAccessService;

  beforeEach(() => {
    // Reset mocks before each test
    fileSystemRepo = new FileSystemRepository({} as any) as jest.Mocked<FileSystemRepository>;
    revisionRepo = new RevisionRepository({} as any) as jest.Mocked<RevisionRepository>;
    shareLinkRepo = new ShareLinkRepository({} as any) as jest.Mocked<ShareLinkRepository>;
    storageService = new StorageService() as jest.Mocked<StorageService>;
    workspaceAccess = new WorkspaceAccessService({} as any, {} as any) as jest.Mocked<WorkspaceAccessService>;

    // Mock specific methods
    storageService.deleteFolder = vi.fn();
    fileSystemRepo.findById = vi.fn();
    fileSystemRepo.hardDelete = vi.fn();

    fileSystemService = new FileSystemService(
      fileSystemRepo,
      revisionRepo,
      shareLinkRepo,
      storageService,
      workspaceAccess,
    );
  });

  describe('hardDelete', () => {
    it('should call storageService.deleteFolder with the correct prefix for a file with a revision', async () => {
      const membershipId = 'mem-123';
      const fileId = 'file-abc';
      const workspaceId = 'ws-def';

      const mockFile: FileSystemEntry = {
        id: fileId,
        name: 'Test File',
        type: 'file',
        workspaceId: workspaceId,
        parentId: null,
        createdBy: membershipId,
        lastModifiedBy: membershipId,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        deletedBy: null,
        isStarred: false,
        isShared: false,
        mimeType: 'application/x-odocs',
        extension: '.odocs',
        size: BigInt(1024),
        currentRevisionId: 'rev-1',
        fileIndex: 1,
        displayName: 'Test File',
        description: null,
        viewCount: 0,
      };

      // Setup mock return value
      (fileSystemRepo.findById as jest.Mock).mockResolvedValue(mockFile);

      // Call the method
      await fileSystemService.hardDelete(membershipId, fileId);

      // Assertions
      const expectedPrefix = `workspaces/${workspaceId}/files/${fileId}/`;
      expect(storageService.deleteFolder).toHaveBeenCalledTimes(1);
      expect(storageService.deleteFolder).toHaveBeenCalledWith(expectedPrefix);
      expect(fileSystemRepo.hardDelete).toHaveBeenCalledTimes(1);
      expect(fileSystemRepo.hardDelete).toHaveBeenCalledWith(fileId);
    });

    it('should not call storageService.deleteFolder for a folder', async () => {
        const membershipId = 'mem-123';
        const folderId = 'folder-abc';
        const workspaceId = 'ws-def';

        const mockFolder: FileSystemEntry = {
          id: folderId,
          name: 'Test Folder',
          type: 'folder',
          workspaceId: workspaceId,
          parentId: null,
          createdBy: membershipId,
          lastModifiedBy: membershipId,
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
          deletedBy: null,
          isStarred: false,
          isShared: false,
          mimeType: null,
          extension: null,
          size: null,
          currentRevisionId: null,
          fileIndex: 2,
          displayName: 'Test Folder',
          description: null,
          viewCount: 0,
        };

        // Setup mock return value
        (fileSystemRepo.findById as jest.Mock).mockResolvedValue(mockFolder);

        // Call the method
        await fileSystemService.hardDelete(membershipId, folderId);

        // Assertions
        expect(storageService.deleteFolder).not.toHaveBeenCalled();
        expect(fileSystemRepo.hardDelete).toHaveBeenCalledTimes(1);
        expect(fileSystemRepo.hardDelete).toHaveBeenCalledWith(folderId);
      });
  });
});
