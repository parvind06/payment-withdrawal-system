export interface IUser {
  _id: string;              
  name: string;
  email: string;
  password: string;    
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICreateUser {
  name: string;
  email: string;
  password: string;        // optional, default USER
}

export interface IUpdateUser {
  name?: string;
  email?: string;
  isActive?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                   AUTH                                     */
/* -------------------------------------------------------------------------- */

export interface ILoginCredentials {
  email: string;
  password: string;
}

export interface IJWTPayload {
  userId: string;           // Mongo ObjectId
  email: string;
}

export interface IRequestUser extends IJWTPayload {
  iat: number;
  exp: number;
}

export interface IAuthResponse {
  user: Omit<IUser, 'password'>;
  accessToken: string;
  refreshToken: string;
}
