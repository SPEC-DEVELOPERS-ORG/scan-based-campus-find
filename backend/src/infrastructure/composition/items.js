import { createItemRepositoryPort } from '../../application/items/itemRepository.js';
import { mongoItemRepository } from '../adapters/mongo/itemRepository.js';
import { createItemUseCases } from '../../services/itemService.js';
import { createItemQueryRepositoryPort } from '../../application/items/itemQueryRepository.js';
import { mongoItemQueryRepository } from '../adapters/mongo/itemQueryRepository.js';
import { createItemQueryUseCases } from '../../services/itemQueryService.js';
import { createImageRepositoryPort } from '../../application/items/imageRepository.js';
import { mongoImageRepository } from '../adapters/mongo/imageRepository.js';
import { createImageUseCases } from '../../services/imageService.js';
import * as storage from '../../services/storageService.js';

export const itemUseCases = createItemUseCases(createItemRepositoryPort(mongoItemRepository));
export const itemQueryUseCases = createItemQueryUseCases(createItemQueryRepositoryPort(mongoItemQueryRepository), itemUseCases.requireActiveLocation);
export const imageUseCases = createImageUseCases({ repository: createImageRepositoryPort(mongoImageRepository), storage });
