import { Injectable } from '@nestjs/common';
import { AbilityBuilder, createMongoAbility, ExtractSubjectType, InferSubjects, MongoAbility } from '@casl/ability';

// Recursos del sistema (Entidades)
export type Subjects = 'Incidente' | 'Ley' | 'Usuario' | 'all';

// Acciones posibles
export enum Action {
  Manage = 'manage', 
  Create = 'create',
  Read = 'read',
  Update = 'update',
  Delete = 'delete',
}

export type AppAbility = MongoAbility<[Action, Subjects]>;

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: { id: number; role: string }) {
    const { can, cannot, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

    // 1. Reglas para el Admin del Sistema (Master)
    if (user.role === 'Admin_Sistema') {
      can(Action.Manage, 'all'); // Puede hacer TODO
    } 
    
    // 2. Reglas para el Encargado CSIRT
    else if (user.role === 'Encargado_CSIRT') {
      can(Action.Read, 'Ley');
      can(Action.Create, 'Incidente');
      can(Action.Read, 'Incidente');
      // No puede borrar incidentes ni gestionar usuarios
      cannot(Action.Delete, 'Incidente').because('Solo el Admin_Sistema puede borrar reportes oficiales.');
    }

    return build();
  }
}
