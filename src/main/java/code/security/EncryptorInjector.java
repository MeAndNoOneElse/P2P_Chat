package code.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import jakarta.annotation.PostConstruct;

@Component
public class EncryptorInjector {

    @Autowired
    private AttributeEncryptor attributeEncryptor;

    @Autowired
    private EncryptionService encryptionService;

    @PostConstruct
    public void init() {
        attributeEncryptor.setEncryptionService(encryptionService);
    }
}

