import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RegisterGuard } from './register.guard';

const mockAuthService = { login: jest.fn() };
const allowAll = { canActivate: () => true };

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    })
      .overrideGuard(JwtAuthGuard).useValue(allowAll)
      .overrideGuard(RegisterGuard).useValue(allowAll)
      .compile();

    controller = module.get<AuthController>(AuthController);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return token on successful login', async () => {
    const expected = {
      access_token: 'jwt.token',
      user: { id: 1, email: 'admin@erp.com' },
    };
    mockAuthService.login.mockResolvedValue(expected);
    const mockRes = { cookie: jest.fn() };

    const result = await controller.login(
      { email: 'admin@erp.com', password: 'secret123' },
      mockRes,
    );

    expect(result).toEqual({ user: expected.user });
    expect(mockAuthService.login).toHaveBeenCalledWith(
      'admin@erp.com',
      'secret123',
    );
    expect(mockRes.cookie).toHaveBeenCalledWith(
      'access_token',
      expected.access_token,
      expect.any(Object),
    );
  });

  it('should propagate UnauthorizedException from service', async () => {
    mockAuthService.login.mockRejectedValue(
      new UnauthorizedException('Credenciales inválidas'),
    );
    const mockRes = { cookie: jest.fn() };

    await expect(
      controller.login({ email: 'x@x.com', password: '123456' }, mockRes),
    ).rejects.toThrow(UnauthorizedException);
  });
});
