import { User } from "./user";

export interface Tokens {
    accessToken: string,
    refreshToken: string,
}

export interface Auth extends Tokens {
    user: User
}