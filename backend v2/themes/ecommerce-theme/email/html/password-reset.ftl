<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">

<table width="100%" cellpadding="0" cellspacing="0">
    <tr>
        <td align="center">

            <table width="600" cellpadding="0" cellspacing="0"
                   style="background:#ffffff;margin-top:30px;border-radius:10px;overflow:hidden;">

                <tr>
                    <td style="background:#dc3545;padding:25px;text-align:center;">
                        <h1 style="color:white;margin:0;">
                            Password Reset
                        </h1>
                    </td>
                </tr>

                <tr>
                    <td style="padding:40px;">

                        <h2>Hello ${user.firstName!user.username},</h2>

                        <p style="font-size:16px;color:#444;">
                            We received a request to reset your password.
                        </p>

                        <p style="font-size:16px;color:#444;">
                            Click the button below to create a new password.
                        </p>

                        <div style="text-align:center;margin:40px 0;">
                            <a href="${link}"
                               style="
                               background:#dc3545;
                               color:white;
                               text-decoration:none;
                               padding:15px 30px;
                               border-radius:8px;
                               font-size:16px;
                               font-weight:bold;">
                                Reset Password
                            </a>
                        </div>

                        <p style="font-size:14px;color:#777;">
                            This reset link expires within
                            ${linkExpirationFormatter(linkExpiration)}.
                        </p>

                        <hr>

                        <p style="font-size:12px;color:#999;">
                            If you didn't request a password reset,
                            you can safely ignore this email.
                        </p>

                    </td>
                </tr>

                <tr>
                    <td style="
                    background:#f8f9fa;
                    text-align:center;
                    padding:20px;
                    color:#888;
                    font-size:12px;">
                        © 2026 Ecommerce App
                    </td>
                </tr>

            </table>

        </td>
    </tr>
</table>

</body>
</html>